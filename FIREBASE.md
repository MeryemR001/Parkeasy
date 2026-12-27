# Configurer Firebase

Firebase garde les comptes et les places en ligne : tous les téléphones voient le même parking en direct.
Une seule personne du groupe fait ces étapes, une seule fois. Les noms des boutons peuvent varier un peu.

## 1. Créer le projet

1. Ouvrez [console.firebase.google.com](https://console.firebase.google.com) avec un compte Google.
2. Créez un projet, par exemple `parkeasy`. Google Analytics n'est pas utile.

## 2. Activer les comptes

1. Ouvrez **Authentication**, puis **Commencer**.
2. Dans **Mode de connexion**, choisissez **Adresse e-mail/Mot de passe**.
3. Activez la première option et enregistrez.

## 3. Créer la base et publier les règles

1. Ouvrez **Firestore Database**, puis **Créer une base de données**.
2. Choisissez un emplacement en Europe, puis le **mode production** (jamais le mode test).
3. Ouvrez l'onglet **Règles** et effacez tout.
4. Copiez tout le contenu du fichier `firestore.rules` du projet, collez-le, puis cliquez sur **Publier**.

Sans cette étape, l'application affiche « Action refusée ». Il faut publier de nouveau chaque fois que
`firestore.rules` change.

## 4. Copier les clés dans `.env`

1. Roue dentée, **Paramètres du projet**, puis **Vos applications**.
2. Cliquez sur l'icône **Web** `</>` (même pour un téléphone), donnez un nom et enregistrez.
3. Dans le dossier du projet, copiez le modèle :

```powershell
Copy-Item .env.example .env
```

4. Ouvrez `.env` et collez chaque valeur après le signe `=`, sans guillemets ni espaces :

| Dans Firebase | Dans `.env` |
| --- | --- |
| `apiKey` | `EXPO_PUBLIC_FIREBASE_API_KEY` |
| `authDomain` | `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN` |
| `projectId` | `EXPO_PUBLIC_FIREBASE_PROJECT_ID` |
| `storageBucket` | `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET` |
| `messagingSenderId` | `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` |
| `appId` | `EXPO_PUBLIC_FIREBASE_APP_ID` |

Le fichier `.env` n'est pas envoyé sur GitHub. Ces clés ne sont pas des mots de passe : elles sont visibles dans
toute application Firebase. Ce sont les règles de l'étape 3 qui protègent les données.

## 5. Relancer l'application

```powershell
npx expo start --clear
```

Les comptes créés avant Firebase restent sur le téléphone : créez-en un nouveau avec **Inscription**.

## 6. Choisir l'administrateur

1. Créez votre compte dans l'application avec une **vraie adresse**, puis ouvrez le lien reçu par e-mail
   (regardez aussi dans les spams). Sans confirmation, le profil n'est pas créé et on
   ne voit pas le parking.
2. Dans la console : **Authentication > Utilisateurs**, copiez l'**UID** de votre compte.
3. **Firestore Database > Données > users**, ouvrez le document qui porte cet UID.
4. Changez le champ `role` : `conducteur` devient `admin`.

Personne ne peut le faire depuis l'application : les règles le refusent.

## 7. Créer les places

Dans l'application : **Profil > Administrer le parking > Créer les 240 places**. Si la connexion coupe, touchez le
bouton une deuxième fois : les places déjà créées ne changent pas.

## 8. Vérifier à deux

1. Connectez deux téléphones avec deux comptes différents et ouvrez la même zone.
2. Le premier se gare : la place devient occupée sur le deuxième, sans rien toucher.

## Limites gratuites

L'offre gratuite (Spark) donne 50 000 lectures par jour. Ouvrir l'application lit environ 270 places, donc on peut
l'ouvrir plus de 150 fois par jour. C'est assez pour le projet et la présentation.
