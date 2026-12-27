// Toutes les couleurs, tailles et formes de l'application sont ici.
// Identité : le panneau « P ». Le bleu et le blanc dominent.
// Vert, orange et rouge servent seulement à l'état des places, en petites touches.

// Symboles d'état : pastille de couleur, dessin blanc. Identiques dans les deux thèmes.
const signaux = {
  signalLibre: '#0B7A3B',
  signalOccupee: '#C4202F',
  signalAVerifier: '#A85400',
  signalHorsService: '#4A63A0',
  surSignal: '#FFFFFF',
  // Le grand panneau bleu de la connexion et de l'accueil
  panneau: '#0A4DCC',
  panneauTrait: '#3A72DC',
  surPanneau: '#FFFFFF',
  surPanneauDoux: '#DCE8FF',
  boutonPanneau: '#FFFFFF',
  surBoutonPanneau: '#0A4DCC',
};

const clair = {
  ...signaux,
  nom: 'clair',
  fond: '#FFFFFF',
  surface: '#EAF1FF',
  surfaceHaute: '#D6E4FF',
  bordure: '#B7CCF5',
  texte: '#062B73',
  texteDoux: '#3D5690',
  accent: '#0A4DCC',
  surAccent: '#FFFFFF',
  accentTexte: '#0A4DCC',
  libre: '#0A6B34',
  occupee: '#B01C2A',
  aVerifier: '#8A4500',
  aVerifierFond: '#FFF3E5',
  horsService: '#3D5690',
  erreur: '#B01C2A',
  erreurFond: '#FDECEE',
  voile: 'rgba(6, 43, 115, 0.55)',
  // Plan
  sol: '#EAF1FF',
  placeLibre: '#FFFFFF',
  placeOccupee: '#D6E4FF',
  marquage: '#9DB9EE', // lignes peintes
  mur: '#062B73',
  surMur: '#FFFFFF',
  maVoiture: '#0A4DCC',
  voitures: ['#FFFFFF', '#8EACE6', '#4F74C2', '#1F3F88', '#C3D5F8'],
  contourVoiture: '#3D5690',
  vitre: '#062B73',
  phare: '#FFFFFF',
  feu: '#C4202F',
};

const sombre = {
  ...signaux,
  nom: 'sombre',
  fond: '#061533', // bleu nuit
  surface: '#0E2350',
  surfaceHaute: '#17326B',
  bordure: '#2C4A8C',
  texte: '#F3F7FF',
  texteDoux: '#B4C7EF',
  accent: '#2C67E6',
  surAccent: '#FFFFFF',
  accentTexte: '#93B8FF',
  libre: '#7BE0A3',
  occupee: '#FFA3AA',
  aVerifier: '#FFBB73',
  aVerifierFond: '#33240F',
  horsService: '#B4C7EF',
  erreur: '#FFA3AA',
  erreurFond: '#3A1620',
  voile: 'rgba(2, 8, 22, 0.7)',
  sol: '#0E2350',
  placeLibre: '#061533',
  placeOccupee: '#17326B',
  marquage: '#4566AE',
  mur: '#93B8FF',
  surMur: '#061533',
  maVoiture: '#2C67E6',
  voitures: ['#EAF1FF', '#8EACE6', '#5C80CC', '#3A5AA3', '#C3D5F8'],
  contourVoiture: '#061533',
  vitre: '#061533',
  phare: '#FFFFFF',
  feu: '#FF7A85',
};

export const themes = { clair, sombre };

export const espaces = { xxs: 2, xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32, xxxl: 48 };

export const rayons = { xs: 4, s: 8, m: 14, l: 22, rond: 999 };

export const traits = { fin: 1, moyen: 2, epais: 3, peinture: 5 };

// Lexend a été dessinée pour se lire vite : les titres et les chiffres.
// Figtree, plus discrète : le texte.
export const polices = {
  normal: 'Figtree_400Regular',
  gras: 'Figtree_600SemiBold',
  titre: 'Lexend_600SemiBold',
  chiffre: 'Lexend_700Bold',
};

export const textes = {
  compteur: { fontFamily: polices.chiffre, fontSize: 132, lineHeight: 140, letterSpacing: -6 },
  geant: { fontFamily: polices.chiffre, fontSize: 52, lineHeight: 60, letterSpacing: -1 },
  etat: { fontFamily: polices.chiffre, fontSize: 36, lineHeight: 44 },
  chrono: { fontFamily: polices.chiffre, fontSize: 40, lineHeight: 50 },
  marque: { fontFamily: polices.chiffre, fontSize: 32, lineHeight: 40, letterSpacing: -0.6 },
  titre: { fontFamily: polices.titre, fontSize: 25, lineHeight: 32, letterSpacing: -0.4 },
  nombre: { fontFamily: polices.chiffre, fontSize: 25, lineHeight: 30 },
  action: { fontFamily: polices.titre, fontSize: 20, lineHeight: 26 },
  sousTitre: { fontFamily: polices.titre, fontSize: 18, lineHeight: 24 },
  corps: { fontFamily: polices.normal, fontSize: 16, lineHeight: 23 },
  corpsFort: { fontFamily: polices.gras, fontSize: 16, lineHeight: 22 },
  petit: { fontFamily: polices.normal, fontSize: 14, lineHeight: 19 },
  onglet: { fontFamily: polices.gras, fontSize: 11, lineHeight: 15 },
  numero: { fontFamily: polices.titre, fontSize: 15, lineHeight: 18 },
  sol: { fontFamily: polices.gras, fontSize: 11, lineHeight: 14 },
  solZone: { fontFamily: polices.chiffre, fontSize: 60, lineHeight: 72 },
};

export const tailles = {
  toucheMin: 48, // hauteur minimale confortable pour le doigt
  boutonGrand: 64, // l'action principale de l'écran
  largeurMax: 560, // évite un contenu trop étiré sur tablette
  iconeXs: 14,
  iconeS: 18,
  iconeM: 24,
  iconeL: 40,
  logo: 32,
  // Connexion
  decorPart: 0.3, // part de l'écran
  decorMin: 190,
  decorMax: 300,
  // Accueil
  decorAccueil: 96, // largeur des places dessinées à droite du compteur
  decorAccueilHaut: 74,
  decorAccueilLarge: 360, // en dessous, l'écran est trop étroit pour les voitures
  tuileZone: 72,
  jauge: 4,
  // Plan
  uniteMax: 8.5, // points par unité du plan : évite des places énormes sur tablette
  zoomMax: 2.4,
  zoomPas: 1.5,
  zoomLisible: 0.75, // en dessous, toucher une place rapproche d'abord
  placeSerree: 52, // en dessous, une place occupée ne montre pas son type
  legendeMin: 360, // largeur d'écran nécessaire à la légende
  numeroPlace: 20,
  motPlace: 16,
  repere: 22, // symbole d'état posé sur une place
  tiret: 12,
  voitureLargeur: 44, // dimensions du dessin de la voiture
  voitureLongueur: 84,
  // Places dessinées (détail, écrans vides)
  placeLargeur: 104,
  placeHauteur: 136,
  detailBande: 220,
  detailPlaceLargeur: 100,
  detailVoiture: 140,
  chrono: 256,
  chronoTrait: 14,
  pastilleHistorique: 56,
  hauteurOnglets: 64,
  textePlafond: 1.3, // agrandissement maximal du texte système
};

// Animations courtes. Reanimated les coupe tout seul si le téléphone demande
// de « réduire les animations » ; les autres le vérifient avec useReducedMotion.
export const durees = {
  court: 150,
  moyen: 250,
  voiture: 450,
  camera: 420, // déplacement du plan vers une zone
  trace: 650, // le chemin se dessine
  compteur: 600,
  message: 4200,
};

export const opacites = { attenue: 0.35, appuye: 0.75, inactif: 0.45 };
