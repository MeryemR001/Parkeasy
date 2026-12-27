// Règles du parking, sans écran ni base de données.
// Le service local et Firebase utilisent les mêmes fonctions.
import { DELAI_A_VERIFIER, DELAI_RAPPEL, NUMERO_MAX, TYPES, lireNumero } from './parkingConfig';
import { ErreurApp } from './erreurs';

export const ETATS = {
  LIBRE: 'libre',
  OCCUPEE: 'occupee',
  A_VERIFIER: 'a_verifier',
};

// État réel : une place occupée sans nouvelle depuis 4 h 30 devient « à vérifier ».
// On le calcule avec l'heure : cela marche même si le téléphone du conducteur est éteint.
export function etatEffectif(place, maintenant) {
  if (place.etat === ETATS.OCCUPEE && maintenant > place.confirmeLe + DELAI_A_VERIFIER) {
    return ETATS.A_VERIFIER;
  }
  return place.etat;
}

// Vrai si ce stationnement correspond encore à la place (même numéro de session).
export function stationnementValide(stationnement, place) {
  return Boolean(stationnement && place && place.sessionId === stationnement.sessionId);
}

export function rappelNecessaire(place, maintenant) {
  return maintenant >= place.confirmeLe + DELAI_RAPPEL;
}

// Vérifie qu'on peut se garer, sinon lance une erreur claire.
export function verifierSeGarer(place, dejaGare) {
  if (!place) throw new ErreurApp('place_introuvable');
  if (dejaGare) throw new ErreurApp('deja_gare');
  if (!place.active) throw new ErreurApp('place_desactivee');
  if (place.etat !== ETATS.LIBRE) throw new ErreurApp('place_prise');
}

// Vérifie qu'on peut confirmer l'état d'une place.
export function verifierConfirmation(place, nouvelEtat, maintenant) {
  if (!place) throw new ErreurApp('place_introuvable');
  if (![ETATS.LIBRE, ETATS.OCCUPEE].includes(nouvelEtat)) throw new ErreurApp('etat_invalide');
  if (!place.active) throw new ErreurApp('place_desactivee');
  if (etatEffectif(place, maintenant) !== ETATS.A_VERIFIER) {
    throw new ErreurApp('verification_inutile');
  }
}

// Une place libre n'a plus de session. Sinon on garde la session du conducteur garé.
export function sessionApresChangement(place, nouvelEtat) {
  return nouvelEtat === ETATS.LIBRE ? null : place.sessionId;
}

// Nettoie et vérifie le formulaire de l'administrateur.
export function validerPlace({ numero, type, indication }) {
  const propre = {
    numero: String(numero ?? '').trim().toUpperCase(),
    type: type ?? 'standard',
    indication: String(indication ?? '').trim(),
  };
  if (!/^N[12]-[A-D]-[0-9]{2}$/.test(propre.numero)) throw new ErreurApp('numero_invalide');
  const { n, zone } = lireNumero(propre.numero);
  if (n < 1 || n > NUMERO_MAX) throw new ErreurApp('numero_invalide');
  if (!TYPES[propre.type]) throw new ErreurApp('type_invalide');
  if (propre.indication.length > 60) throw new ErreurApp('indication_longue');
  return { ...propre, zone };
}

export function validerInscription({ nom, email, motDePasse, confirmation }) {
  const taille = String(nom ?? '').trim().length;
  if (taille < 2 || taille > 40) throw new ErreurApp('nom_invalide');
  validerConnexion({ email, motDePasse });
  if (motDePasse.length < 6) throw new ErreurApp('mot_de_passe_court');
  if (motDePasse !== confirmation) throw new ErreurApp('mots_de_passe_differents');
}

export function validerConnexion({ email, motDePasse }) {
  if (!/^\S+@\S+\.\S+$/.test(String(email ?? '').trim())) throw new ErreurApp('email_invalide');
  if (!motDePasse) throw new ErreurApp('mot_de_passe_vide');
}

// Les numéros ont toujours deux chiffres : l'ordre alphabétique suffit.
export const comparerPlaces = (a, b) => a.numero.localeCompare(b.numero);

// Compteurs d'une zone. Les places désactivées ne comptent pas.
// « libres » est rangé par type pour savoir où chercher sans lire toutes les places.
export function compterZone(places) {
  const libres = Object.fromEntries(Object.keys(TYPES).map((type) => [type, 0]));
  let total = 0;
  places.forEach((place) => {
    if (!place.active) return;
    total += 1;
    if (place.etat === ETATS.LIBRE) libres[place.type] += 1;
  });
  return { total, libres };
}

export const sommeLibres = (zone) => Object.values(zone.libres).reduce((somme, n) => somme + n, 0);

// Additionne plusieurs zones : un niveau, ou tout le parking.
export function additionnerZones(zones) {
  return zones.reduce(
    (somme, zone) => ({ total: somme.total + zone.total, libres: somme.libres + sommeLibres(zone) }),
    { total: 0, libres: 0 },
  );
}
