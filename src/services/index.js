// Choisit le service : Firebase si .env est rempli, sinon tout reste sur le téléphone.
import { creerServiceLocal } from './serviceLocal';

// Expo remplace ces variables au démarrage : il faut les écrire en entier.
const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

export const firebaseConfigure = Boolean(config.apiKey && config.projectId && config.appId);

// Firebase n'est chargé que s'il est configuré.
export const service = firebaseConfigure
  ? require('./serviceFirebase').creerServiceFirebase(config)
  : creerServiceLocal();
