// Service local : utilisé quand Firebase n'est pas configuré.
// Il a les mêmes fonctions que le service Firebase, et range tout sur le téléphone :
// comptes, places, stationnements et historique restent après la fermeture de l'application.
import { ErreurApp } from './erreurs';
import { proteger, verifier } from './motDePasse';
import { PLACES_INITIALES } from './parkingConfig';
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
import { ecrire, lire } from './stockage';

const MINUTE = 60 * 1000;
const CLE_COMPTES = 'parkeasy.local.comptes';
const CLE_SESSION = 'parkeasy.local.session';
const CLE_PARKING = 'parkeasy.local.parking';

// Administrateur local. Le mot de passe est dans README.md ; ici, seulement son empreinte.
const COMPTE_ADMIN = {
  uid: 'local-admin',
  nom: 'Administrateur',
  email: 'admin@parkeasy.ma',
  role: 'admin',
  sel: '03e5dc7f5e2de06b7a36f905eba0d03a',
  empreinte: '41b37158d39465c98dbeee5c73d8646188b57dbf419fdcf0340992e94113c65f',
};

// Au départ, le niveau 1 est plus rempli que le niveau 2.
const REMPLISSAGE = {
  'N1-A': 0.87, 'N1-B': 0.76, 'N1-C': 0.68, 'N1-D': 0.6,
  'N2-A': 0.62, 'N2-B': 0.5, 'N2-C': 0.4, 'N2-D': 0.3,
};

const estFictive = (place) => Boolean(place.sessionId?.startsWith('autre-'));

function creerPlaces(maintenant) {
  return PLACES_INITIALES.map((place, i) => {
    const hasard = ((i * 7919 + 131) % 997) / 997; // toujours le même parking au premier lancement
    const occupee = hasard < REMPLISSAGE[place.zone];
    return {
      ...place,
      id: place.numero,
      active: true,
      etat: occupee ? ETATS.OCCUPEE : ETATS.LIBRE,
      sessionId: occupee ? `autre-${i}` : null,
      confirmeLe: maintenant - Math.round(5 + hasard * 170) * MINUTE,
    };
  });
}

// Les voitures déjà garées au départ sont fictives : après une longue fermeture, on rafraîchit leur heure
// pour que tout le parking ne devienne pas « à vérifier ».
function rafraichir(places, maintenant) {
  return places.map((place, i) =>
    estFictive(place) && maintenant - place.confirmeLe > 180 * MINUTE
      ? { ...place, confirmeLe: maintenant - (5 + ((i * 37) % 170)) * MINUTE }
      : place,
  );
}

export function creerServiceLocal() {
  let comptes = []; // comptes créés avec l'écran Inscription
  let places = [];
  let stationnements = {}; // uid -> { placeId, sessionId, debut }
  let historiques = {}; // uid -> [{ id, numero, debut, fin }]
  let utilisateur = null;
  let compteur = 0;

  // Sans serveur, on ne peut pas envoyer d'e-mail : l'adresse est acceptée.
  const profil = (c) => ({ uid: c.uid, nom: c.nom, email: c.email, role: c.role, emailVerifie: true });
  const tousLesComptes = () => [COMPTE_ADMIN, ...comptes];

  // --- Lecture au démarrage : toutes les fonctions attendent qu'elle soit finie ---
  const pret = (async () => {
    const [comptesLus, session, parking] = await Promise.all([
      lire(CLE_COMPTES, []),
      lire(CLE_SESSION, null),
      lire(CLE_PARKING, null),
    ]);
    comptes = comptesLus;
    places = parking ? rafraichir(parking.places, Date.now()) : creerPlaces(Date.now());
    stationnements = parking?.stationnements ?? {};
    historiques = parking?.historiques ?? {};
    const compte = tousLesComptes().find((c) => c.uid === session);
    utilisateur = compte ? profil(compte) : null;
  })();

  // --- Abonnements : un écran abonné est prévenu seulement si ses données ont changé ---
  const abonnes = new Set();
  const publier = () => abonnes.forEach((envoyer) => envoyer());
  function abonner(lireValeur, rappel) {
    let actif = true;
    let dernier;
    const envoyer = () => {
      const valeur = lireValeur();
      const texte = JSON.stringify(valeur);
      if (!actif || texte === dernier) return;
      dernier = texte;
      rappel(valeur);
    };
    abonnes.add(envoyer);
    pret.then(envoyer);
    return () => {
      actif = false;
      abonnes.delete(envoyer);
    };
  }

  // Les écritures se suivent dans l'ordre : la dernière gagne toujours.
  let ecriture = Promise.resolve();
  function enregistrer() {
    ecriture = ecriture.then(() => ecrire(CLE_PARKING, { places, stationnements, historiques }));
    return ecriture;
  }
  async function valider() {
    publier();
    await enregistrer();
  }

  // --- Petites aides ---
  const nouvelId = (debut) => `${debut}-${Date.now()}-${(compteur += 1)}`;
  const trouver = (placeId) => places.find((p) => p.id === placeId) ?? null;
  function changer(placeId, changements) {
    places = places.map((p) => (p.id === placeId ? { ...p, ...changements } : p));
  }
  async function exigerAdmin() {
    await pret;
    if (utilisateur?.role !== 'admin') throw new ErreurApp('reserve_admin');
  }
  function monStationnementValide(uid) {
    const st = stationnements[uid];
    if (!stationnementValide(st, st && trouver(st.placeId))) throw new ErreurApp('pas_gare');
    return st;
  }
  function archiver(uid) {
    const st = stationnements[uid];
    const ligne = { id: st.sessionId, numero: st.placeId, debut: st.debut, fin: Date.now() };
    historiques = { ...historiques, [uid]: [ligne, ...(historiques[uid] ?? [])].slice(0, 50) };
    const { [uid]: _termine, ...reste } = stationnements;
    stationnements = reste;
  }
  async function ouvrirSession(compte) {
    utilisateur = profil(compte);
    await ecrire(CLE_SESSION, compte.uid);
    publier();
  }

  return {
    estLocal: true,

    // Comptes
    ecouterUtilisateur: (rappel) => abonner(() => utilisateur, rappel),
    async inscrire({ nom, email, motDePasse }) {
      await pret;
      const adresse = email.trim().toLowerCase();
      const dejaPris = () => tousLesComptes().some((c) => c.email === adresse);
      if (dejaPris()) throw new ErreurApp('email_utilise');
      const secret = await proteger(motDePasse);
      if (dejaPris()) throw new ErreurApp('email_utilise');
      // Le rôle est toujours « conducteur » : personne ne peut se nommer administrateur.
      const compte = { uid: nouvelId('local'), nom: nom.trim(), email: adresse, role: 'conducteur', ...secret };
      comptes = [...comptes, compte];
      await ecrire(CLE_COMPTES, comptes);
      await ouvrirSession(compte);
    },
    async connecter({ email, motDePasse }) {
      await pret;
      const adresse = email.trim().toLowerCase();
      const compte = tousLesComptes().find((c) => c.email === adresse);
      if (!compte || !(await verifier(motDePasse, compte))) throw new ErreurApp('identifiants_faux');
      await ouvrirSession(compte);
    },
    async deconnecter() {
      utilisateur = null;
      await ecrire(CLE_SESSION, null);
      publier();
    },

    // Lecture en temps réel : les compteurs, une seule zone, ou une seule place
    ecouterZones: (rappel) =>
      abonner(() => {
        const zones = {};
        places.forEach((p) => (zones[p.zone] ??= []).push(p));
        return Object.fromEntries(Object.entries(zones).map(([id, liste]) => [id, compterZone(liste)]));
      }, rappel),
    ecouterZone: (zone, rappel) => abonner(() => places.filter((p) => p.zone === zone), rappel),
    ecouterPlace: (placeId, rappel) => abonner(() => trouver(placeId), rappel),
    ecouterStationnement: (uid, rappel) => abonner(() => stationnements[uid] ?? null, rappel),
    ecouterHistorique: (uid, rappel) => abonner(() => historiques[uid] ?? [], rappel),

    // Se garer, prolonger, libérer
    async seGarer(uid, placeId) {
      await pret;
      // Pas d'attente entre la vérification et l'écriture : un seul conducteur peut réussir.
      const ancien = stationnements[uid];
      verifierSeGarer(trouver(placeId), stationnementValide(ancien, ancien && trouver(ancien.placeId)));
      const sessionId = nouvelId('session');
      const debut = Date.now();
      changer(placeId, { etat: ETATS.OCCUPEE, sessionId, confirmeLe: debut });
      stationnements = { ...stationnements, [uid]: { placeId, sessionId, debut } };
      await valider();
    },
    async liberer(uid) {
      await pret;
      const st = monStationnementValide(uid);
      changer(st.placeId, { etat: ETATS.LIBRE, sessionId: null, confirmeLe: Date.now() });
      archiver(uid);
      await valider();
    },
    async prolonger(uid) {
      await pret;
      const st = monStationnementValide(uid);
      changer(st.placeId, { etat: ETATS.OCCUPEE, confirmeLe: Date.now() });
      await valider();
    },
    // Range un stationnement terminé par quelqu'un d'autre (administrateur, vérification).
    async cloturer(uid) {
      await pret;
      const st = stationnements[uid];
      if (!st || stationnementValide(st, trouver(st.placeId))) return false;
      archiver(uid);
      await valider();
      return true;
    },
    async confirmerEtat(placeId, etat) {
      await pret;
      if (!utilisateur) throw new ErreurApp('acces_refuse');
      const place = trouver(placeId);
      verifierConfirmation(place, etat, Date.now());
      changer(placeId, { etat, sessionId: sessionApresChangement(place, etat), confirmeLe: Date.now() });
      await valider();
    },

    // Administration
    async ajouterPlace(donnees) {
      await exigerAdmin();
      const place = validerPlace(donnees);
      if (trouver(place.numero)) throw new ErreurApp('numero_existe');
      const nouvelle = { ...place, id: place.numero, active: true, etat: ETATS.LIBRE, sessionId: null, confirmeLe: Date.now() };
      places = [...places, nouvelle].sort(comparerPlaces);
      await valider();
    },
    async modifierPlace(placeId, donnees) {
      await exigerAdmin();
      const { type, indication } = validerPlace({ ...donnees, numero: placeId });
      changer(placeId, { type, indication });
      await valider();
    },
    async activerPlace(placeId, active) {
      await exigerAdmin();
      changer(placeId, { active });
      await valider();
    },
    async corrigerEtat(placeId, etat) {
      await exigerAdmin();
      const place = trouver(placeId);
      if (!place) throw new ErreurApp('place_introuvable');
      changer(placeId, { etat, sessionId: sessionApresChangement(place, etat), confirmeLe: Date.now() });
      await valider();
    },
    async creerPlacesInitiales() {
      await exigerAdmin();
      if (places.length) return;
      places = creerPlaces(Date.now());
      await valider();
    },
  };
}
