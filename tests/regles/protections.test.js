// Essaie de tricher directement contre firestore.rules, sans passer par l'application.
import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import {
  collection, collectionGroup, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc, updateDoc, writeBatch,
} from 'firebase/firestore';
import { baseDe, creerEnvironnement, ilYA, placeTest, remplir } from './outils';

let env, alice, bob, admin, anonyme;

beforeAll(async () => { env = await creerEnvironnement('demo-protections'); });
afterAll(() => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await remplir(env, {
    'users/alice': { nom: 'Alice', role: 'conducteur', creeLe: ilYA(100) },
    'users/bob': { nom: 'Bob', role: 'conducteur', creeLe: ilYA(100) },
    'users/admin': { nom: 'Admin', role: 'admin', creeLe: ilYA(100) },
    'places/N1-A-01': placeTest('N1-A-01'),
    'places/N1-A-02': placeTest('N1-A-02', { etat: 'occupee', sessionId: 'sAlice', confirmeLe: ilYA(60) }),
    'places/N1-A-03': placeTest('N1-A-03', { etat: 'occupee', sessionId: 'sVieux', confirmeLe: ilYA(271) }),
    'places/N1-A-04': placeTest('N1-A-04', { active: false }),
    'stationnements/alice': { placeId: 'N1-A-02', sessionId: 'sAlice', debut: ilYA(60) },
  });
  alice = baseDe(env, 'alice');
  bob = baseDe(env, 'bob');
  admin = baseDe(env, 'admin');
  anonyme = env.unauthenticatedContext().firestore();
});

const libre = () => ({ etat: 'libre', sessionId: null, confirmeLe: serverTimestamp() });

function seGarer(db, uid, placeId, sessionId) {
  const lot = writeBatch(db);
  lot.update(doc(db, 'places', placeId), { etat: 'occupee', sessionId, confirmeLe: serverTimestamp() });
  lot.set(doc(db, 'stationnements', uid), { placeId, sessionId, debut: serverTimestamp() });
  return lot.commit();
}

test('sans connexion, on ne lit rien', async () => {
  await assertFails(getDocs(collection(anonyme, 'places')));
  await assertSucceeds(getDocs(collection(bob, 'places')));
});

test('personne ne peut se donner le rôle administrateur', async () => {
  const eve = baseDe(env, 'eve');
  await assertFails(setDoc(doc(eve, 'users/eve'), { nom: 'Eve', role: 'admin', creeLe: serverTimestamp() }));
  await assertSucceeds(setDoc(doc(eve, 'users/eve'), { nom: 'Eve', role: 'conducteur', creeLe: serverTimestamp() }));
  await assertFails(updateDoc(doc(eve, 'users/eve'), { role: 'admin' }));
  await assertFails(deleteDoc(doc(eve, 'users/eve')));
  await assertFails(updateDoc(doc(admin, 'users/bob'), { role: 'admin' }));
});

test('le nom et le stationnement des autres sont invisibles, même pour l’administrateur', async () => {
  for (const db of [bob, admin]) {
    await assertFails(getDoc(doc(db, 'users/alice')));
    await assertFails(getDoc(doc(db, 'stationnements/alice')));
    await assertFails(getDocs(collection(db, 'users')));
    await assertFails(getDocs(collection(db, 'stationnements')));
    await assertFails(getDocs(collection(db, 'users/alice/historique')));
    await assertFails(getDocs(collectionGroup(db, 'historique')));
  }
  await assertSucceeds(getDoc(doc(alice, 'users/alice')));
});

test('on ne peut pas ajouter son nom dans une place', async () => {
  await assertFails(updateDoc(doc(bob, 'places/N1-A-01'), { nom: 'Bob' }));
  await assertFails(updateDoc(doc(admin, 'places/N1-A-01'), { nom: 'Bob' }));
});

test('se garer sur une place libre marche, sauf si elle est prise ou désactivée', async () => {
  await assertSucceeds(seGarer(bob, 'bob', 'N1-A-01', 'sBob'));
  await assertFails(seGarer(admin, 'admin', 'N1-A-02', 'sX'));
  await assertFails(seGarer(admin, 'admin', 'N1-A-03', 'sX'));
  await assertFails(seGarer(admin, 'admin', 'N1-A-04', 'sX'));
});

test('une seule place à la fois, même en trichant', async () => {
  await assertFails(seGarer(alice, 'alice', 'N1-A-01', 'sDeux'));
  // Effacer son stationnement sans libérer la place est refusé.
  await assertFails(deleteDoc(doc(alice, 'stationnements/alice')));
  // Occuper une place sans écrire de stationnement est refusé.
  await assertFails(updateDoc(doc(bob, 'places/N1-A-01'), { etat: 'occupee', sessionId: 's', confirmeLe: serverTimestamp() }));
  // Écrire un stationnement sans occuper la place, ou pour quelqu'un d'autre, est refusé.
  await assertFails(setDoc(doc(bob, 'stationnements/bob'), { placeId: 'N1-A-02', sessionId: 'sAlice', debut: serverTimestamp() }));
  await assertFails(seGarer(bob, 'alice', 'N1-A-01', 's'));
});

test('seul le conducteur garé ou un administrateur libère une place occupée', async () => {
  await assertFails(updateDoc(doc(bob, 'places/N1-A-02'), libre()));
  await assertSucceeds(updateDoc(doc(alice, 'places/N1-A-02'), libre()));
});

test('l’administrateur peut libérer, et l’ancien conducteur ne contrôle plus la place', async () => {
  await assertSucceeds(updateDoc(doc(admin, 'places/N1-A-02'), libre()));
  await assertSucceeds(seGarer(bob, 'bob', 'N1-A-02', 'sBob'));
  await assertFails(updateDoc(doc(alice, 'places/N1-A-02'), libre()));
  await assertSucceeds(seGarer(alice, 'alice', 'N1-A-01', 'sNouveau'));
});

test('place à vérifier (4 h 30) : tout utilisateur connecté peut confirmer', async () => {
  await assertFails(updateDoc(doc(anonyme, 'places/N1-A-03'), libre()));
  await assertFails(updateDoc(doc(bob, 'places/N1-A-03'), { etat: 'occupee', sessionId: 'volee', confirmeLe: serverTimestamp() }));
  await assertSucceeds(updateDoc(doc(bob, 'places/N1-A-03'), { etat: 'occupee', confirmeLe: serverTimestamp() }));
  // Elle est de nouveau occupée : Bob ne peut plus la libérer.
  await assertFails(updateDoc(doc(bob, 'places/N1-A-03'), libre()));
});

test('avant 4 h 30, la place n’est pas à vérifier', async () => {
  await remplir(env, { 'places/N1-A-03': placeTest('N1-A-03', { etat: 'occupee', sessionId: 's', confirmeLe: ilYA(268) }) });
  await assertFails(updateDoc(doc(bob, 'places/N1-A-03'), libre()));
});

test('on ne peut pas mentir sur l’heure', async () => {
  await assertFails(updateDoc(doc(alice, 'places/N1-A-02'), { etat: 'occupee', confirmeLe: ilYA(-600) }));
  await assertSucceeds(updateDoc(doc(alice, 'places/N1-A-02'), { etat: 'occupee', confirmeLe: serverTimestamp() }));
});

test('seul l’administrateur gère les places', async () => {
  const nouvelle = { ...placeTest('N1-A-31'), confirmeLe: serverTimestamp() };
  await assertFails(setDoc(doc(bob, 'places/N1-A-31'), nouvelle));
  await assertFails(updateDoc(doc(bob, 'places/N1-A-01'), { active: false }));
  await assertFails(updateDoc(doc(bob, 'places/N1-A-01'), { type: 'pmr' }));
  await assertSucceeds(setDoc(doc(admin, 'places/N1-A-31'), nouvelle));
  await assertSucceeds(updateDoc(doc(admin, 'places/N1-A-31'), { active: false, type: 'famille' }));
  await assertFails(updateDoc(doc(admin, 'places/N1-A-31'), { type: 'vip' }));
  await assertFails(updateDoc(doc(admin, 'places/N1-A-31'), { zone: 'N2-D' }));
  await assertFails(setDoc(doc(admin, 'places/N1-A-36'), { ...placeTest('N1-A-36'), confirmeLe: serverTimestamp() }));
  await assertFails(setDoc(doc(admin, 'places/mauvais'), nouvelle));
  await assertFails(deleteDoc(doc(admin, 'places/N1-A-01')));
});

test('on ne peut pas inventer un historique', async () => {
  await assertFails(setDoc(doc(alice, 'users/alice/historique/x'), { numero: 'N1-A-02', debut: ilYA(60), fin: serverTimestamp() }));
  await assertFails(setDoc(doc(alice, 'users/alice/historique/sAlice'), { numero: 'N1-A-02', debut: ilYA(60), fin: serverTimestamp() }));
});

test('sans e-mail confirmé, on ne voit pas le parking et on ne se gare pas', async () => {
  const zoe = env.authenticatedContext('zoe', { email_verified: false }).firestore();
  await assertFails(setDoc(doc(zoe, 'users/zoe'), { nom: 'Zoé', role: 'conducteur', creeLe: serverTimestamp() }));
  await assertFails(getDocs(collection(zoe, 'places')));
  await assertFails(seGarer(zoe, 'zoe', 'N1-A-01', 'sZoe'));
  await assertFails(updateDoc(doc(zoe, 'places/N1-A-03'), libre()));
  await assertSucceeds(seGarer(baseDe(env, 'zoe'), 'zoe', 'N1-A-01', 'sZoe'));
});
