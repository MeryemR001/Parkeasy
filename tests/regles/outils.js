import { readFileSync } from 'fs';
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { Timestamp, doc, setDoc } from 'firebase/firestore';

export const creerEnvironnement = (projectId) =>
  initializeTestEnvironment({
    projectId,
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
  });

// Un utilisateur qui a confirmé son adresse e-mail.
export const baseDe = (env, uid) => env.authenticatedContext(uid, { email_verified: true }).firestore();

export const ilYA = (minutes) => Timestamp.fromMillis(Date.now() - minutes * 60000);

export const placeTest = (numero, changements) => ({
  numero, zone: numero.slice(0, 4), type: 'standard', indication: '', active: true,
  etat: 'libre', sessionId: null, confirmeLe: ilYA(10), ...changements,
});

// Prépare les données sans passer par les règles.
export async function remplir(env, documents) {
  await env.withSecurityRulesDisabled(async (contexte) => {
    for (const [chemin, donnees] of Object.entries(documents)) {
      await setDoc(doc(contexte.firestore(), chemin), donnees);
    }
  });
}
