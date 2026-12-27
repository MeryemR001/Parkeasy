// Vrais comptes Firebase (émulateur Auth) avec le service complet de l'application.
import { deleteApp, getApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import { connectFirestoreEmulator, doc, getDoc, getFirestore } from 'firebase/firestore';
import { creerServiceFirebase } from '../../src/services/serviceFirebase';

jest.mock('react-native', () => ({ Platform: { OS: 'web' } }));
jest.mock('@react-native-async-storage/async-storage', () => ({}));

const compte = { nom: 'Lina', email: `lina${Date.now()}@test.fr`, motDePasse: 'secret1' };
let service;
let recus;
let arreter;

beforeAll(() => {
  service = creerServiceFirebase({ apiKey: 'test', projectId: 'demo-parkeasy', appId: 'test' });
  connectAuthEmulator(getAuth(), 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(getFirestore(), '127.0.0.1', 8080);
  recus = [];
  arreter = service.ecouterUtilisateur((u) => recus.push(u));
});
afterAll(async () => {
  arreter();
  await deleteApp(getApp());
});

async function attendreUtilisateur(condition) {
  for (let i = 0; i < 100; i += 1) {
    if (recus.length && condition(recus.at(-1))) return recus.at(-1);
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error(`Jamais reçu : ${JSON.stringify(recus)}`);
}

test('inscription, déconnexion, reconnexion et erreurs', async () => {
  await service.inscrire(compte);
  const lina = await attendreUtilisateur((u) => u?.email === compte.email);
  expect(lina).toMatchObject({ email: compte.email, role: 'conducteur', emailVerifie: false });

  // Avant la confirmation : aucun profil dans la base, parking invisible.
  const profilExiste = async () => (await getDoc(doc(getFirestore(), 'users', lina.uid))).exists();
  expect(await profilExiste()).toBe(false);
  const lirePlaces = () =>
    new Promise((resolve, reject) => {
      const stop = service.ecouterZones((zones) => { setTimeout(() => stop()); resolve(zones); }, reject);
    });
  await expect(lirePlaces()).rejects.toMatchObject({ code: 'permission-denied' });
  await expect(service.verifierEmail()).rejects.toMatchObject({ code: 'email_non_confirme' });
  await service.renvoyerEmail();

  // On ouvre le lien reçu (l'émulateur garde les e-mails).
  const reponse = await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-parkeasy/oobCodes');
  const liens = (await reponse.json()).oobCodes.filter((c) => c.email === compte.email);
  expect(liens).toHaveLength(2); // inscription + renvoi
  expect((await fetch(liens.at(-1).oobLink)).ok).toBe(true);
  await service.verifierEmail();
  await attendreUtilisateur((u) => u?.emailVerifie && u.nom === 'Lina');
  expect(await profilExiste()).toBe(true);
  expect(await lirePlaces()).toEqual({});

  await service.deconnecter();
  await attendreUtilisateur((u) => u === null);
  await expect(service.connecter({ ...compte, motDePasse: 'mauvais' })).rejects.toMatchObject({ code: expect.stringMatching(/^auth\//) });
  await expect(service.inscrire(compte)).rejects.toMatchObject({ code: 'auth/email-already-in-use' });

  await service.connecter(compte);
  await attendreUtilisateur((u) => u?.nom === 'Lina');
  await service.deconnecter();
});

test('« Utiliser une autre adresse » supprime le compte en attente', async () => {
  const attente = { ...compte, email: `attente${Date.now()}@test.fr` };
  await service.inscrire(attente);
  await service.annulerInscription();
  await attendreUtilisateur((u) => u === null);
  await expect(service.connecter(attente)).rejects.toMatchObject({ code: expect.stringMatching(/^auth\//) });
  await service.inscrire(attente); // l'adresse est de nouveau libre
  await service.annulerInscription();
});
