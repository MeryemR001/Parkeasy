# ParkEasy

Application mobile qui montre en temps réel les places libres d'un parking.
Projet d'école : React Native, Expo SDK 58, JavaScript, Firebase.

## Installation

Il faut :

- [Node.js](https://nodejs.org) 22 ou plus récent (projet testé avec Node 24) ;
- l'application **Expo Go** sur votre téléphone (App Store ou Play Store), version 58.

Dans le dossier du projet :

```bash
npm install
npm start
```

Scannez le QR code avec Expo Go (Android) ou avec l'appareil photo (iPhone).
Le téléphone et l'ordinateur doivent être sur le même Wi-Fi. Si le réseau de l'école bloque la connexion :

```bash
npx expo start --tunnel
```

Pour un aperçu dans le navigateur : `npm run web` (sans notifications ni vibrations).

## Comptes

Créez votre compte conducteur avec l'écran **Inscription**.

Sans Firebase, un seul compte existe déjà, l'administrateur :

| E-mail | Mot de passe |
| --- | --- |
| `admin@parkeasy.ma` | `Mall-zqd7-jnxs` |

Il n'est jamais affiché dans l'application. Avec Firebase, ce compte n'existe pas : l'administrateur se choisit
à la main dans la console (voir [FIREBASE.md](FIREBASE.md), étape 6).

## Sans Firebase

Sans configuration, tout est enregistré sur le téléphone : comptes, place occupée et historique restent après la
fermeture de l'application. Les mots de passe ne sont pas enregistrés, seulement leur empreinte (PBKDF2 avec sel).
Des voitures fictives sont déjà garées au premier lancement. Ensuite, une place change seulement par une action. Deux téléphones ne partagent rien.

## Utiliser Firebase

Suivez [FIREBASE.md](FIREBASE.md). Dès que le fichier `.env` est rempli, l'application utilise Firebase.
Chaque personne doit alors confirmer son adresse avec le lien reçu par e-mail.

## Le parking

L'adresse et la position GPS du Morocco Mall sont réelles. **Le plan est fictif** : les 2 niveaux, les 4 zones,
les 240 places et les noms des portes ont été inventés pour le projet. Projet étudiant, non affilié au Morocco Mall.

## Tests

```bash
npm test               # règles du parking, service local, parcours dans l'application
npm run test:regles    # firestore.rules et comptes, avec l'émulateur Firebase (Java 21 obligatoire)
npx expo-doctor        # vérifie les versions
```

## Dossiers

| Dossier | Contenu |
| --- | --- |
| `src/screens` | les 9 écrans et la navigation |
| `src/components` | les éléments réutilisables : plan, voiture, chronomètre, boutons |
| `src/context` | les données partagées : thème, utilisateur, parking |
| `src/services` | les règles, Firebase, le service local, les adresses, le stockage |
| `src/theme` | toutes les couleurs et toutes les tailles |
| `tests` | les tests |
| `firestore.rules` | les protections de la base de données |

Le détail de chaque fonction est dans [EXPLICATION.md](EXPLICATION.md).

## Problèmes fréquents

- **« Project is incompatible with this version of Expo Go »** : mettez Expo Go à jour. Si Expo Go est plus
  récent que le projet, installez la version 58 depuis [expo.dev/go](https://expo.dev/go).
- **Le fichier `.env` n'est pas pris en compte** : relancez avec `npx expo start --clear`.
- **Avertissement `expo-notifications` dans Expo Go** : normal. Il concerne les notifications envoyées par un
  serveur. ParkEasy utilise seulement des notifications locales.
