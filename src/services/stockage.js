// Stockage local sur le téléphone : thème, favoris, dernière place.
import AsyncStorage from '@react-native-async-storage/async-storage';

const CLE_THEME = 'parkeasy.theme';
// Favoris et dernière place sont rangés par utilisateur.
const cleFavoris = (uid) => `parkeasy.favoris.${uid}`;
const cleDernierePlace = (uid) => `parkeasy.dernierePlace.${uid}`;

// Un problème de stockage ne doit jamais bloquer l'application.
export async function lire(cle, valeurParDefaut) {
  try {
    const texte = await AsyncStorage.getItem(cle);
    return texte === null ? valeurParDefaut : JSON.parse(texte);
  } catch {
    return valeurParDefaut;
  }
}

export async function ecrire(cle, valeur) {
  try {
    await AsyncStorage.setItem(cle, JSON.stringify(valeur));
  } catch (erreur) {
    console.warn('Stockage local impossible :', erreur.message);
  }
}

export const lireTheme = () => lire(CLE_THEME, 'clair');
export const ecrireTheme = (nom) => ecrire(CLE_THEME, nom);
export const lireFavoris = (uid) => lire(cleFavoris(uid), []);
export const ecrireFavoris = (uid, favoris) => ecrire(cleFavoris(uid), favoris);
export const lireDernierePlace = (uid) => lire(cleDernierePlace(uid), null);
export const ecrireDernierePlace = (uid, place) => ecrire(cleDernierePlace(uid), place);
