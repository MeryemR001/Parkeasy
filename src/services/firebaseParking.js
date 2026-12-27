// Lecture et écriture du parking dans Cloud Firestore.
// Collections :
//   places/{numero}                      visible par tous les connectés, sans aucun nom
//   stationnements/{uid}                 privé : la place occupée par cet utilisateur
//   users/{uid}                          privé : nom et rôle
//   users/{uid}/historique/{sessionId}   privé : stationnements terminés
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { ErreurApp } from './erreurs';
import { PLACES_INITIALES, ZONES } from './parkingConfig';
import {
  ETATS,
  comparerPlaces,
  compterZone,
  sessionApresChangement,
  stationnementValide,
  validerPlace,
  verifierConfirmation,
  verifierSeGarer,
} from './regles';

// Firestore renvoie des Timestamp : l'application travaille en millisecondes.
const enMs = (temps) => temps?.toMillis?.() ?? Date.now();

function lirePlace(snap) {
  if (!snap?.exists()) return null;
  const donnees = snap.data();
  return { ...donnees, id: snap.id, confirmeLe: enMs(donnees.confirmeLe) };
}

export function creerServiceParking(db) {
  const refPlace = (placeId) => doc(db, 'places', placeId);
  const refStationnement = (uid) => doc(db, 'stationnements', uid);
  const refHistorique = (uid, sessionId) => doc(db, 'users', uid, 'historique', sessionId);

  // Écoute une liste de places, triée par numéro.
  function ecouterListe(requete, rappel, erreur) {
    return onSnapshot(
      requete,
      (snap) => {
        // Hors ligne au démarrage, Firestore envoie une liste vide : on attend le serveur.
        if (snap.empty && snap.metadata.fromCache) return;
        rappel(snap.docs.map(lirePlace).sort(comparerPlaces));
      },
      erreur,
    );
  }

  // Lit le stationnement et sa place dans une transaction.
  async function lireMonStationnement(transaction, uid) {
    const snap = await transaction.get(refStationnement(uid));
    if (!snap.exists()) return { stationnement: null, place: null, valide: false };
    const stationnement = snap.data();
    const place = lirePlace(await transaction.get(refPlace(stationnement.placeId)));
    return { stationnement, place, valide: stationnementValide(stationnement, place) };
  }

  // Déplace le stationnement terminé vers l'historique.
  function archiver(transaction, uid, stationnement) {
    transaction.delete(refStationnement(uid));
    transaction.set(refHistorique(uid, stationnement.sessionId), {
      numero: stationnement.placeId,
      debut: stationnement.debut,
      fin: serverTimestamp(),
    });
  }

  return {
    // --- Lecture en temps réel ---
    // Compteurs de chaque zone. On lit les 240 places une fois, puis seulement les changements.
    ecouterZones(rappel, erreur) {
      return ecouterListe(
        collection(db, 'places'),
        (places) => {
          const zones = {};
          places.forEach((p) => (zones[p.zone] ??= []).push(p));
          rappel(Object.fromEntries(Object.entries(zones).map(([id, liste]) => [id, compterZone(liste)])));
        },
        erreur,
      );
    },
    ecouterZone(zone, rappel, erreur) {
      return ecouterListe(query(collection(db, 'places'), where('zone', '==', zone)), rappel, erreur);
    },
    ecouterPlace(placeId, rappel, erreur) {
      return onSnapshot(
        refPlace(placeId),
        (snap) => {
          if (!snap.exists() && snap.metadata.fromCache) return;
          rappel(lirePlace(snap));
        },
        erreur,
      );
    },
    ecouterStationnement(uid, rappel, erreur) {
      return onSnapshot(
        refStationnement(uid),
        (snap) => rappel(snap.exists() ? { ...snap.data(), debut: enMs(snap.data().debut) } : null),
        erreur,
      );
    },
    ecouterHistorique(uid, rappel, erreur) {
      const requete = query(collection(db, 'users', uid, 'historique'), orderBy('fin', 'desc'), limit(50));
      return onSnapshot(
        requete,
        (snap) =>
          rappel(
            snap.docs.map((d) => ({
              id: d.id,
              numero: d.data().numero,
              debut: enMs(d.data().debut),
              fin: enMs(d.data().fin),
            })),
          ),
        erreur,
      );
    },

    // --- Se garer : si deux personnes choisissent la même place, une seule réussit ---
    async seGarer(uid, placeId) {
      // Numéro de session au hasard : il ne dit pas qui est garé.
      const sessionId = doc(collection(db, 'places')).id;
      try {
        await runTransaction(db, async (transaction) => {
          const place = lirePlace(await transaction.get(refPlace(placeId)));
          const { valide } = await lireMonStationnement(transaction, uid);
          verifierSeGarer(place, valide);
          transaction.update(refPlace(placeId), {
            etat: ETATS.OCCUPEE,
            sessionId,
            confirmeLe: serverTimestamp(),
          });
          transaction.set(refStationnement(uid), { placeId, sessionId, debut: serverTimestamp() });
        });
      } catch (erreur) {
        // Le perdant de la course peut recevoir « permission-denied » : on explique pourquoi.
        if (erreur?.code === 'permission-denied') {
          const place = lirePlace(await getDoc(refPlace(placeId)));
          if (place && place.etat !== ETATS.LIBRE) throw new ErreurApp('place_prise');
        }
        throw erreur;
      }
    },

    async liberer(uid) {
      await runTransaction(db, async (transaction) => {
        const { stationnement, valide } = await lireMonStationnement(transaction, uid);
        if (!valide) throw new ErreurApp('pas_gare');
        transaction.update(refPlace(stationnement.placeId), {
          etat: ETATS.LIBRE,
          sessionId: null,
          confirmeLe: serverTimestamp(),
        });
        archiver(transaction, uid, stationnement);
      });
    },

    // « Oui, je suis toujours garé » : relance les 4 heures.
    async prolonger(uid) {
      await runTransaction(db, async (transaction) => {
        const { stationnement, valide } = await lireMonStationnement(transaction, uid);
        if (!valide) throw new ErreurApp('pas_gare');
        transaction.update(refPlace(stationnement.placeId), {
          etat: ETATS.OCCUPEE,
          confirmeLe: serverTimestamp(),
        });
      });
    },

    // Range un stationnement terminé par quelqu'un d'autre (administrateur, vérification).
    async cloturer(uid) {
      return runTransaction(db, async (transaction) => {
        const { stationnement, valide } = await lireMonStationnement(transaction, uid);
        if (!stationnement || valide) return false;
        archiver(transaction, uid, stationnement);
        return true;
      });
    },

    async confirmerEtat(placeId, etat) {
      await runTransaction(db, async (transaction) => {
        const place = lirePlace(await transaction.get(refPlace(placeId)));
        verifierConfirmation(place, etat, Date.now());
        transaction.update(refPlace(placeId), {
          etat,
          sessionId: sessionApresChangement(place, etat),
          confirmeLe: serverTimestamp(),
        });
      });
    },

    // --- Administration (les règles Firestore vérifient aussi le rôle) ---
    async ajouterPlace(donnees) {
      const place = validerPlace(donnees);
      await runTransaction(db, async (transaction) => {
        const snap = await transaction.get(refPlace(place.numero));
        if (snap.exists()) throw new ErreurApp('numero_existe');
        transaction.set(refPlace(place.numero), nouvellePlace(place));
      });
    },
    async modifierPlace(placeId, donnees) {
      const { type, indication } = validerPlace({ ...donnees, numero: placeId });
      await updateDoc(refPlace(placeId), { type, indication });
    },
    async activerPlace(placeId, active) {
      await updateDoc(refPlace(placeId), { active });
    },
    async corrigerEtat(placeId, etat) {
      await runTransaction(db, async (transaction) => {
        const place = lirePlace(await transaction.get(refPlace(placeId)));
        if (!place) throw new ErreurApp('place_introuvable');
        transaction.update(refPlace(placeId), {
          etat,
          sessionId: sessionApresChangement(place, etat),
          confirmeLe: serverTimestamp(),
        });
      });
    },
    async creerPlacesInitiales() {
      // Les places qui existent déjà ne sont pas touchées : on peut relancer après une coupure.
      const existantes = new Set((await getDocs(collection(db, 'places'))).docs.map((d) => d.id));
      // Une zone par envoi. N1-A passe en dernier : le bouton reste visible tant que tout n'est pas créé.
      for (const zone of [...ZONES].reverse()) {
        const manquantes = PLACES_INITIALES.filter((p) => p.zone === zone && !existantes.has(p.numero));
        const lot = writeBatch(db);
        manquantes.forEach((place) => lot.set(refPlace(place.numero), nouvellePlace(place)));
        await lot.commit();
      }
    },
  };
}

function nouvellePlace(place) {
  return { ...place, active: true, etat: ETATS.LIBRE, sessionId: null, confirmeLe: serverTimestamp() };
}
