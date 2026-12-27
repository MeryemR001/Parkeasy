// Données du parking en temps réel et actions de l'utilisateur.
import * as Haptics from 'expo-haptics';
import { useNetworkState } from 'expo-network';
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { service } from '../services';
import { ErreurApp, messageErreur } from '../services/erreurs';
import { annulerRappel, programmerRappel } from '../services/rappel';
import { stationnementValide } from '../services/regles';
import { ecrireDernierePlace, ecrireFavoris, lireDernierePlace, lireFavoris } from '../services/stockage';
import { useAuth } from './AuthContext';

const ParkingContext = createContext(null);

const etatInitial = {
  zones: null, // compteurs par zone ; null = pas encore chargés
  zoneAffichee: 'N1-A', // la seule zone dont on écoute les places
  placesParZone: {}, // zone -> places déjà reçues
  placeSuivie: undefined, // la place de mon stationnement
  stationnement: undefined, // undefined = pas encore chargé, null = pas garé
  historique: null,
  favoris: [],
  dernierePlace: null,
  erreur: null, // erreur de lecture, affichée à la place du plan
  message: null, // petit message sous le titre
  maintenant: Date.now(), // sert à savoir quelles places sont « à vérifier »
};

export function reducteurParking(etat, action) {
  switch (action.type) {
    case 'RECU': // une ou plusieurs données sont arrivées
      return { ...etat, ...action.donnees };
    case 'PLACES':
      return { ...etat, placesParZone: { ...etat.placesParZone, [action.zone]: action.places } };
    case 'ERREUR':
      return { ...etat, erreur: action.erreur };
    case 'MESSAGE':
      return { ...etat, message: action.message };
    case 'HEURE':
      return { ...etat, maintenant: Date.now() };
    case 'REINITIALISER':
      return { ...etatInitial, maintenant: Date.now() };
    default:
      return etat;
  }
}

// Une vibration impossible (web, vieux téléphone) ne doit rien bloquer.
const vibrer = (type) => Haptics.notificationAsync(type).catch(() => {});

export function ParkingProvider({ children }) {
  const { utilisateur } = useAuth();
  const uid = utilisateur?.emailVerifie ? utilisateur.uid : undefined; // rien avant la confirmation de l'e-mail
  const [etat, dispatch] = useReducer(reducteurParking, etatInitial);
  const [essai, relancer] = useReducer((n) => n + 1, 0);
  const horsLigne = useNetworkState().isConnected === false;

  const annoncer = useCallback((texte, type = 'succes') => {
    dispatch({ type: 'MESSAGE', message: { texte, type, id: Date.now() } });
  }, []);
  const effacerMessage = useCallback(() => dispatch({ type: 'MESSAGE', message: null }), []);

  // Abonnements : ils commencent à la connexion et s'arrêtent à la déconnexion.
  useEffect(() => {
    dispatch({ type: 'REINITIALISER' });
    if (!uid) return undefined;
    let actif = true;
    const recevoir = (cle) => (valeur) => {
      if (actif) dispatch({ type: 'RECU', donnees: { [cle]: valeur } });
    };
    const echouer = (e) => {
      if (actif) dispatch({ type: 'ERREUR', erreur: messageErreur(e) });
    };
    const arrets = [
      service.ecouterZones(recevoir('zones'), echouer),
      service.ecouterStationnement(uid, recevoir('stationnement'), echouer),
      service.ecouterHistorique(uid, recevoir('historique'), echouer),
    ];
    lireFavoris(uid).then(recevoir('favoris'));
    lireDernierePlace(uid).then(recevoir('dernierePlace'));
    return () => {
      actif = false;
      arrets.forEach((arreter) => arreter());
    };
  }, [uid, essai]);

  // Le détail des places est écouté pour une seule zone : celle du plan.
  const { zoneAffichee } = etat;
  useEffect(() => {
    if (!uid) return undefined;
    let actif = true;
    const arreter = service.ecouterZone(
      zoneAffichee,
      (places) => actif && dispatch({ type: 'PLACES', zone: zoneAffichee, places }),
      (e) => actif && dispatch({ type: 'ERREUR', erreur: messageErreur(e) }),
    );
    return () => {
      actif = false;
      arreter();
    };
  }, [uid, zoneAffichee, essai]);
  const choisirZone = useCallback((zone) => dispatch({ type: 'RECU', donnees: { zoneAffichee: zone } }), []);

  // Ma place est écoutée à part : elle peut être dans une autre zone que celle du plan.
  const idGare = etat.stationnement?.placeId;
  useEffect(() => {
    if (!uid || !idGare) return undefined;
    let actif = true;
    const arreter = service.ecouterPlace(
      idGare,
      (place) => actif && dispatch({ type: 'RECU', donnees: { placeSuivie: { id: idGare, place } } }),
      (e) => actif && dispatch({ type: 'ERREUR', erreur: messageErreur(e) }),
    );
    return () => {
      actif = false;
      arreter();
    };
  }, [uid, idGare, essai]);

  // Horloge lente : met à jour les places « à vérifier ».
  useEffect(() => {
    const minuterie = setInterval(() => dispatch({ type: 'HEURE' }), 20000);
    return () => clearInterval(minuterie);
  }, []);

  // Ma place : le stationnement compte seulement si la place porte la même session.
  const { zones, stationnement, placeSuivie } = etat;
  const places = etat.placesParZone[zoneAffichee] ?? null;
  const placeRecue = Boolean(idGare) && placeSuivie?.id === idGare;
  const placeLiee = placeRecue ? placeSuivie.place : null;
  const maPlace = stationnementValide(stationnement, placeLiee) ? placeLiee : null;

  const memoriserDernierePlace = useCallback(
    (numero) => {
      const derniere = { numero, fin: Date.now() };
      ecrireDernierePlace(uid, derniere);
      dispatch({ type: 'RECU', donnees: { dernierePlace: derniere } });
    },
    [uid],
  );

  // Quelqu'un d'autre a libéré ma place : on range le stationnement et on prévient.
  const sessionPerdue =
    placeRecue && stationnement && !maPlace && !horsLigne ? stationnement.sessionId : null;
  const numeroPerdu = stationnement?.placeId;
  useEffect(() => {
    if (!sessionPerdue) return;
    service
      .cloturer(uid)
      .then((termine) => {
        if (!termine) return;
        memoriserDernierePlace(numeroPerdu);
        annoncer(`La place ${numeroPerdu} a été signalée libre. Votre stationnement est terminé.`, 'info');
      })
      .catch(() => {}); // on réessaiera au prochain démarrage
  }, [sessionPerdue, numeroPerdu, uid, annoncer, memoriserDernierePlace]);

  // Rappel local : programmé quand on se gare, relancé quand on confirme, annulé au départ.
  const numeroGare = maPlace?.numero;
  const confirmeLe = maPlace?.confirmeLe;
  const stationnementConnu = stationnement === null || placeRecue;
  const chargementTermine = !uid || (zones !== null && stationnementConnu);
  const refusSignale = useRef(false);
  useEffect(() => {
    if (!chargementTermine) return;
    if (!numeroGare) {
      annulerRappel().catch(() => {});
      return;
    }
    programmerRappel(numeroGare, confirmeLe)
      .then((programme) => {
        if (programme || refusSignale.current) return;
        refusSignale.current = true;
        annoncer(`Garé en ${numeroGare}. Sans notifications, le rappel de 4 h s’affichera seulement ici.`, 'info');
      })
      .catch(() => {});
  }, [chargementTermine, numeroGare, confirmeLe, annoncer]);

  // Lance une action, puis affiche le succès ou l'erreur. Renvoie true si tout va bien.
  const executer = useCallback(
    async (action, succes) => {
      try {
        if (horsLigne && !service.estLocal) throw new ErreurApp('hors_ligne');
        await action();
        dispatch({ type: 'HEURE' });
        vibrer(Haptics.NotificationFeedbackType.Success);
        if (succes) annoncer(succes);
        return true;
      } catch (e) {
        vibrer(Haptics.NotificationFeedbackType.Error);
        annoncer(messageErreur(e), 'erreur');
        return false;
      }
    },
    [horsLigne, annoncer],
  );

  const actions = useMemo(
    () => ({
      // Pas de message : la voiture qui se gare à l'écran suffit.
      seGarer: (placeId) => executer(() => service.seGarer(uid, placeId)),
      async liberer(numero) {
        const reussi = await executer(() => service.liberer(uid), `Place ${numero} libérée. Bonne route !`);
        if (reussi) memoriserDernierePlace(numero);
        return reussi;
      },
      prolonger: () => executer(() => service.prolonger(uid), 'C’est noté. Prochain rappel dans 4 h.'),
      confirmerEtat: (placeId, nouvelEtat) =>
        executer(() => service.confirmerEtat(placeId, nouvelEtat), `Merci ! La place ${placeId} est à jour.`),
      ajouterPlace: (donnees) => executer(() => service.ajouterPlace(donnees), 'Place ajoutée.'),
      modifierPlace: (placeId, donnees) =>
        executer(() => service.modifierPlace(placeId, donnees), `Place ${placeId} modifiée.`),
      activerPlace: (placeId, active) =>
        executer(
          () => service.activerPlace(placeId, active),
          active ? `Place ${placeId} remise en service.` : `Place ${placeId} désactivée.`,
        ),
      corrigerEtat: (placeId, nouvelEtat) =>
        executer(() => service.corrigerEtat(placeId, nouvelEtat), `État de ${placeId} corrigé.`),
      creerPlacesInitiales: () => executer(service.creerPlacesInitiales, 'Les 240 places sont créées.'),
    }),
    [uid, executer, memoriserDernierePlace],
  );

  const { favoris } = etat;
  const basculerFavori = useCallback(
    (placeId) => {
      const suivants = favoris.includes(placeId)
        ? favoris.filter((id) => id !== placeId)
        : [...favoris, placeId];
      dispatch({ type: 'RECU', donnees: { favoris: suivants } });
      ecrireFavoris(uid, suivants);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    },
    [favoris, uid],
  );

  const valeur = useMemo(
    () => ({
      ...etat,
      ...actions,
      places,
      maPlace,
      choisirZone,
      chargement: zones === null || !stationnementConnu,
      horsLigne,
      estLocal: service.estLocal,
      reessayer: relancer,
      basculerFavori,
      annoncer,
      effacerMessage,
    }),
    [etat, actions, places, maPlace, choisirZone, zones, stationnementConnu, horsLigne, basculerFavori, annoncer, effacerMessage],
  );
  return <ParkingContext.Provider value={valeur}>{children}</ParkingContext.Provider>;
}

export const useParking = () => useContext(ParkingContext);

// Une place précise, en temps réel. undefined = pas encore reçue, null = elle n'existe pas.
export function usePlace(placeId) {
  const [recue, setRecue] = useState({ id: null, place: undefined });
  useEffect(
    () => service.ecouterPlace(placeId, (place) => setRecue({ id: placeId, place }), () => setRecue({ id: placeId, place: null })),
    [placeId],
  );
  return recue.id === placeId ? recue.place : undefined;
}
