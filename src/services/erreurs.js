// Transforme les erreurs techniques en messages simples en français.

const MESSAGES = {
  // Règles du parking
  place_introuvable: 'Cette place n’existe plus.',
  place_prise: 'Trop tard : quelqu’un vient de prendre cette place. Choisissez-en une autre.',
  place_desactivee: 'Cette place est hors service.',
  deja_gare: 'Vous occupez déjà une place. Libérez-la avant d’en prendre une autre.',
  pas_gare: 'Vous n’occupez pas cette place.',
  verification_inutile: 'L’état de cette place vient déjà d’être confirmé.',
  etat_invalide: 'Cet état n’existe pas.',
  reserve_admin: 'Cette action est réservée à l’administrateur.',
  numero_existe: 'Une place porte déjà ce numéro.',
  numero_invalide: 'Écrivez le niveau, la zone et un nombre de 01 à 35, par exemple N1-A-31.',
  type_invalide: 'Ce type de place n’existe pas.',
  indication_longue: 'L’indication ne doit pas dépasser 60 caractères.',
  // Comptes
  nom_invalide: 'Le nom doit avoir entre 2 et 40 caractères.',
  email_invalide: 'Cette adresse e-mail n’est pas valide.',
  email_non_confirme: 'Votre e-mail n’est pas encore confirmé. Ouvrez le lien reçu, puis réessayez.',
  email_utilise: 'Un compte existe déjà avec cette adresse e-mail.',
  mot_de_passe_vide: 'Écrivez votre mot de passe.',
  mot_de_passe_court: 'Le mot de passe doit avoir au moins 6 caractères.',
  mots_de_passe_differents: 'Les deux mots de passe sont différents.',
  identifiants_faux: 'E-mail ou mot de passe incorrect.',
  trop_essais: 'Trop d’essais. Attendez quelques minutes avant de recommencer.',
  auth_desactivee: 'La connexion par e-mail n’est pas activée dans Firebase (voir FIREBASE.md).',
  config_firebase: 'La configuration Firebase est incorrecte. Vérifiez le fichier .env.',
  // Réseau
  hors_ligne: 'Pas de connexion Internet. Vérifiez votre réseau puis réessayez.',
  acces_refuse: 'Action refusée. L’état a peut-être changé : regardez le plan puis réessayez.',
  inconnue: 'Une erreur est survenue. Réessayez.',
};

const CODES_FIREBASE = {
  'auth/email-already-in-use': 'email_utilise',
  'auth/invalid-email': 'email_invalide',
  'auth/weak-password': 'mot_de_passe_court',
  'auth/invalid-credential': 'identifiants_faux',
  'auth/wrong-password': 'identifiants_faux',
  'auth/user-not-found': 'identifiants_faux',
  'auth/too-many-requests': 'trop_essais',
  'auth/operation-not-allowed': 'auth_desactivee',
  'auth/invalid-api-key': 'config_firebase',
  'auth/api-key-not-valid.-please-pass-a-valid-api-key.': 'config_firebase',
  'auth/configuration-not-found': 'auth_desactivee',
  'auth/network-request-failed': 'hors_ligne',
  unavailable: 'hors_ligne',
  'deadline-exceeded': 'hors_ligne',
  'permission-denied': 'acces_refuse',
};

// Erreur prévue par l'application, reconnue par son code.
export class ErreurApp extends Error {
  constructor(code) {
    super(MESSAGES[code] ?? MESSAGES.inconnue);
    this.name = 'ErreurApp';
    this.code = code;
  }
}

export function messageErreur(erreur) {
  const code = CODES_FIREBASE[erreur?.code] ?? erreur?.code;
  return MESSAGES[code] ?? MESSAGES.inconnue;
}
