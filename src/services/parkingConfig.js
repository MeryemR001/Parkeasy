// Réglages du parking du Morocco Mall : adresse, niveaux, zones, places et délais.
// Le plan est fictif (voir README.md). Seules l'adresse et la position GPS sont réelles.
export const PARKING = {
  nom: 'Morocco Mall',
  ville: 'Casablanca',
  adresse: 'Angle boulevard de la Corniche et boulevard de l’Océan, Aïn Diab, 20100 Casablanca',
  latitude: 33.57573,
  longitude: -7.70696,
};

const MINUTE = 60 * 1000;
const HEURE = 60 * MINUTE;

export const DELAI_RAPPEL = 4 * HEURE;
export const DELAI_SANS_REPONSE = 30 * MINUTE;
// Au bout de 4 h 30 sans nouvelle, la place est « à vérifier ».
// Attention : cette durée est aussi écrite dans firestore.rules (270 minutes).
export const DELAI_A_VERIFIER = DELAI_RAPPEL + DELAI_SANS_REPONSE;

export const NIVEAUX = [1, 2];
export const LETTRES = ['A', 'B', 'C', 'D'];
export const PLACES_PAR_RANGEE = 5;
export const PLACES_PAR_ZONE = 30;
// Une rangée reste libre dans chaque zone : l'administrateur peut y ajouter 5 places.
export const NUMERO_MAX = PLACES_PAR_ZONE + PLACES_PAR_RANGEE;

export const TYPES = {
  standard: { mot: 'Standard', icone: 'car' },
  pmr: { mot: 'PMR', icone: 'wheelchair-accessibility' },
  electrique: { mot: 'Électrique', icone: 'ev-station' },
  famille: { mot: 'Famille', icone: 'human-male-child' },
};

// Une zone s'écrit « N1-A », une place « N1-A-12 ».
export const idZone = (niveau, lettre) => `N${niveau}-${lettre}`;
export const idPlace = (zone, n) => `${zone}-${String(n).padStart(2, '0')}`;
export const ZONES = NIVEAUX.flatMap((niveau) => LETTRES.map((lettre) => idZone(niveau, lettre)));

// « N1-A-12 » -> { niveau: 1, lettre: 'A', zone: 'N1-A', n: 12 }
export function lireNumero(numero) {
  const [niveau, lettre, n] = numero.split('-');
  return { niveau: Number(niveau.slice(1)), lettre, zone: `${niveau}-${lettre}`, n: Number(n) };
}

// Les places PMR et famille sont près de la porte du mall : à gauche pour A et C, à droite pour B et D.
const SPECIALES_OUEST = { pmr: [11, 16], famille: [12, 13, 17], electrique: [1, 2, 3] };
const SPECIALES_EST = { pmr: [15, 20], famille: [13, 14, 19], electrique: [3, 4, 5] };

function typeInitial(lettre, n) {
  const speciales = lettre === 'A' || lettre === 'C' ? SPECIALES_OUEST : SPECIALES_EST;
  return Object.keys(speciales).find((type) => speciales[type].includes(n)) ?? 'standard';
}

// Les 240 places de départ : 2 niveaux, 4 zones, 30 places.
export const PLACES_INITIALES = ZONES.flatMap((zone) =>
  Array.from({ length: PLACES_PAR_ZONE }, (_, i) => ({
    numero: idPlace(zone, i + 1),
    zone,
    type: typeInitial(zone.at(-1), i + 1),
    indication: '',
  })),
);
