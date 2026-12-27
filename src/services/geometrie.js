// Géométrie du plan fictif : où se trouve chaque chose sur un niveau.
// L'unité vaut environ 25 cm : une place mesure 10 x 19 unités.
//
//   Porte Océan  | zone A |   | zone B |  Porte Corniche
//   Entrée voitures ->   allée centrale   -> Sortie voitures
//   Porte Jardin | zone C |   | zone D |  Porte Atlas
import { PLACES_PAR_RANGEE, lireNumero } from './parkingConfig';

export const PLACE = { l: 10, h: 19 };
export const ALLEE = 12; // allée entre deux rangées
export const VOIE = 16; // allées centrales
const BORD = 12; // mur et portes, à gauche et à droite
const MARGE = 4; // mur en haut et en bas
const RANGEES = 6;

export const ZONE = {
  l: PLACES_PAR_RANGEE * PLACE.l,
  h: RANGEES * PLACE.h + (RANGEES / 2) * ALLEE,
};
export const NIVEAU = {
  l: 2 * BORD + 2 * ZONE.l + VOIE,
  h: 2 * MARGE + 2 * ZONE.h + 2 * PLACE.h + VOIE,
};
// Largeur montrée quand on regarde une seule zone : la porte, la zone et un bout de la voie.
export const VUE_ZONE = BORD + ZONE.l + 4;

const estEst = (lettre) => lettre === 'B' || lettre === 'D';
const estSud = (lettre) => lettre === 'C' || lettre === 'D';

// Rectangle des 30 places d'une zone.
export function cadreZone(lettre) {
  return {
    x: estEst(lettre) ? BORD + ZONE.l + VOIE : BORD,
    y: estSud(lettre) ? NIVEAU.h - MARGE - ZONE.h : MARGE,
    ...ZONE,
    est: estEst(lettre),
    sud: estSud(lettre),
  };
}

// Milieu des 3 allées d'une zone.
export function alleesZone(lettre) {
  const { y } = cadreZone(lettre);
  return [0, 1, 2].map((i) => y + PLACE.h + ALLEE / 2 + i * (2 * PLACE.h + ALLEE));
}

// Bande libre de chaque zone, au bord de la voie centrale (places 31 à 35).
export function bandeZone(lettre) {
  const cadre = cadreZone(lettre);
  return { x: cadre.x, y: cadre.sud ? cadre.y - PLACE.h : cadre.y + ZONE.h, l: ZONE.l, h: PLACE.h };
}

// sens = 1 : la place s'ouvre vers le bas ; sens = -1 : vers le haut.
export function rectPlace(numero) {
  const { lettre, n } = lireNumero(numero);
  const cadre = cadreZone(lettre);
  const rangee = Math.floor((n - 1) / PLACES_PAR_RANGEE);
  const x = cadre.x + ((n - 1) % PLACES_PAR_RANGEE) * PLACE.l;
  if (rangee >= RANGEES) {
    return { x, y: bandeZone(lettre).y, ...PLACE, sens: cadre.sud ? -1 : 1 };
  }
  const paire = Math.floor(rangee / 2);
  const basse = rangee % 2; // 1 = rangée sous l'allée
  const y = cadre.y + paire * (2 * PLACE.h + ALLEE) + basse * (PLACE.h + ALLEE);
  return { x, y, ...PLACE, sens: basse ? -1 : 1 };
}

// Portes du mall : au bout de l'allée du milieu de chaque zone, aux deux niveaux.
export const ENTREES = [
  { id: 'ocean', nom: 'Porte Océan', lettre: 'A' },
  { id: 'corniche', nom: 'Porte Corniche', lettre: 'B' },
  { id: 'jardin', nom: 'Porte Jardin', lettre: 'C' },
  { id: 'atlas', nom: 'Porte Atlas', lettre: 'D' },
].map((entree) => ({
  ...entree,
  est: estEst(entree.lettre),
  x: estEst(entree.lettre) ? NIVEAU.l : 0,
  y: alleesZone(entree.lettre)[1],
}));

export const VOIE_X = NIVEAU.l / 2; // milieu de la voie verticale
export const VOIE_Y = NIVEAU.h / 2; // milieu de la voie horizontale
