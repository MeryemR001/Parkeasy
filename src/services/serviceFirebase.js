// Démarre Firebase et gère les comptes. Utilisé seulement si le fichier .env est rempli.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import * as Auth from 'firebase/auth';
import { doc, getDoc, getFirestore, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { Platform } from 'react-native';
import { ErreurApp } from './erreurs';
import { creerServiceParking } from './firebaseParking';

export function creerServiceFirebase(config) {
  const dejaLance = getApps().length > 0; // vrai après un rechargement rapide
  const app = dejaLance ? getApp() : initializeApp(config);

  // Sur téléphone, AsyncStorage garde la session ouverte après fermeture de l'application.
  const auth =
    Platform.OS === 'web' || dejaLance
      ? Auth.getAuth(app)
      : Auth.initializeAuth(app, { persistence: Auth.getReactNativePersistence(AsyncStorage) });
  auth.languageCode = 'fr'; // langue de l'e-mail de confirmation
  const db = getFirestore(app);
  const refProfil = (uid) => doc(db, 'users', uid);

  // Le rôle est toujours « conducteur ». Les règles Firestore refusent autre chose.
  const creerProfil = (uid, nom) =>
    setDoc(refProfil(uid), { nom, role: 'conducteur', creeLe: serverTimestamp() });

  // Les règles Firestore lisent « e-mail confirmé » dans le jeton de connexion.
  // Un jeton créé avant la confirmation doit donc être remplacé.
  async function actualiserJeton(compte) {
    if (!compte.emailVerified) return;
    try {
      const { claims } = await compte.getIdTokenResult();
      if (!claims.email_verified) await compte.getIdToken(true);
    } catch {
      // Hors ligne : Firebase le remplacera plus tard.
    }
  }

  // Le profil est créé seulement quand l'adresse e-mail est confirmée, et jamais deux fois en même temps.
  let creation = null;
  function assurerProfil(compte) {
    if (!compte.emailVerified) return Promise.resolve();
    creation ??= (async () => {
      await actualiserJeton(compte);
      const profil = await getDoc(refProfil(compte.uid));
      if (!profil.exists()) await creerProfil(compte.uid, compte.displayName || 'Conducteur');
    })().finally(() => {
      creation = null;
    });
    return creation;
  }
  let publierUtilisateur = () => {};

  return {
    estLocal: false,
    ...creerServiceParking(db),

    ecouterUtilisateur(rappel) {
      let arreterProfil = () => {};
      const arreterAuth = Auth.onAuthStateChanged(auth, async (compte) => {
        arreterProfil();
        arreterProfil = () => {};
        if (!compte) {
          rappel(null);
          return;
        }
        await actualiserJeton(compte);
        if (auth.currentUser !== compte) return; // déconnecté pendant l'attente
        let profil;
        publierUtilisateur = () =>
          rappel({
            uid: compte.uid,
            email: compte.email,
            emailVerifie: compte.emailVerified,
            nom: profil?.nom ?? (compte.displayName || 'Conducteur'),
            role: profil?.role ?? 'conducteur',
          });
        assurerProfil(compte).catch(() => {}); // hors ligne : on réessaiera au prochain démarrage
        // On suit le profil en direct pour connaître le rôle.
        arreterProfil = onSnapshot(
          refProfil(compte.uid),
          (snap) => {
            profil = snap.data();
            publierUtilisateur();
          },
          () => publierUtilisateur(),
        );
      });
      return () => {
        arreterProfil();
        arreterAuth();
      };
    },

    // Firebase a besoin d'un compte en attente pour envoyer le lien.
    // Rien n'est écrit dans Firestore avant la confirmation : le nom attend dans ce compte.
    async inscrire({ nom, email, motDePasse }) {
      const { user } = await Auth.createUserWithEmailAndPassword(auth, email.trim(), motDePasse);
      await Auth.updateProfile(user, { displayName: nom.trim() }).catch(() => {});
      // Si l'envoi échoue, l'écran suivant permet de le renvoyer.
      await Auth.sendEmailVerification(user).catch(() => {});
    },

    renvoyerEmail: () => Auth.sendEmailVerification(auth.currentUser),

    // Demande à Firebase si le lien reçu par e-mail a été ouvert.
    async verifierEmail() {
      const compte = auth.currentUser;
      await compte.reload();
      if (!compte.emailVerified) throw new ErreurApp('email_non_confirme');
      await assurerProfil(compte);
      publierUtilisateur();
    },

    // « Utiliser une autre adresse » : supprime le compte en attente, jamais un compte confirmé.
    async annulerInscription() {
      const compte = auth.currentUser;
      try {
        await compte.reload();
        if (!compte.emailVerified) await Auth.deleteUser(compte);
      } catch {
        // Hors ligne ou connexion trop ancienne : on se déconnecte seulement.
      }
      await Auth.signOut(auth);
    },

    async connecter({ email, motDePasse }) {
      const { user } = await Auth.signInWithEmailAndPassword(auth, email.trim(), motDePasse);
      await assurerProfil(user); // ne fait rien si l'adresse n'est pas confirmée
    },

    deconnecter: () => Auth.signOut(auth),
  };
}
