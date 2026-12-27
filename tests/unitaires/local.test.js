// Service local : comptes, stationnement, et surtout ce qui reste après une fermeture.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { readFileSync } from 'fs';
import { etatEffectif } from '../../src/services/regles';
import { creerServiceLocal } from '../../src/services/serviceLocal';

const HEURE = 3600 * 1000;
const compte = { nom: 'Salma', email: 'Salma@exemple.ma', motDePasse: 'secret12' };
// Le mot de passe de l'administrateur est écrit seulement dans README.md.
const motDePasseAdmin = () => readFileSync('README.md', 'utf8').match(/Mall-\w{4}-\w{4}/)[0];
const admin = () => ({ email: 'admin@parkeasy.ma', motDePasse: motDePasseAdmin() });

let service;
const ouvrir = () => { service = creerServiceLocal(); return service; };
const lire = (ecouter, ...args) =>
  new Promise((resolve) => {
    const arreter = ecouter(...args, (v) => { setTimeout(() => arreter()); resolve(v); });
  });
const place = (id) => lire(service.ecouterPlace, id);
async function deuxPlacesLibres() {
  return (await lire(service.ecouterZone, 'N2-D')).filter((p) => p.etat === 'libre').map((p) => p.id);
}

beforeEach(async () => { await AsyncStorage.clear(); ouvrir(); });
afterEach(() => jest.restoreAllMocks());

test('240 places, 8 compteurs exacts, et une seule zone à la fois', async () => {
  const zones = await lire(service.ecouterZones);
  expect(Object.keys(zones)).toHaveLength(8);
  for (const [id, zone] of Object.entries(zones)) {
    const places = await lire(service.ecouterZone, id);
    expect(places).toHaveLength(30);
    expect(places.every((p) => p.zone === id)).toBe(true);
    const libres = Object.values(zone.libres).reduce((a, b) => a + b, 0);
    expect(libres).toBe(places.filter((p) => p.etat === 'libre').length);
  }
});

test('compte, place occupée et historique restent après la fermeture', async () => {
  await service.inscrire(compte);
  const { uid } = await lire(service.ecouterUtilisateur);
  const [a, b] = await deuxPlacesLibres();
  await service.seGarer(uid, a);
  await service.liberer(uid);
  await service.seGarer(uid, b);

  ouvrir(); // nouvelle ouverture de l'application
  expect(await lire(service.ecouterUtilisateur)).toMatchObject({ uid, nom: 'Salma', role: 'conducteur' });
  expect(await lire(service.ecouterStationnement, uid)).toMatchObject({ placeId: b });
  expect((await place(b)).etat).toBe('occupee');
  expect(await lire(service.ecouterHistorique, uid)).toMatchObject([{ numero: a }]);

  await service.deconnecter();
  ouvrir();
  expect(await lire(service.ecouterUtilisateur)).toBeNull();
  await service.connecter({ ...compte, email: 'salma@exemple.ma' });
  expect((await lire(service.ecouterUtilisateur)).uid).toBe(uid);
});

test('aucun mot de passe en clair sur le téléphone', async () => {
  await service.inscrire(compte);
  await service.connecter(admin());
  const cles = await AsyncStorage.getAllKeys();
  const contenu = JSON.stringify(await Promise.all(cles.map((c) => AsyncStorage.getItem(c))));
  expect(contenu).toContain('empreinte');
  expect(contenu).not.toContain(compte.motDePasse);
  expect(contenu).not.toContain(motDePasseAdmin());
});

test('mauvais mot de passe, compte inconnu, e-mail déjà pris', async () => {
  await service.inscrire(compte);
  for (const essai of [{ ...compte, motDePasse: 'faux12' }, { email: 'x@y.ma', motDePasse: 'secret12' }]) {
    await expect(service.connecter(essai)).rejects.toMatchObject({ code: 'identifiants_faux' });
  }
  await expect(service.inscrire(compte)).rejects.toMatchObject({ code: 'email_utilise' });
  await expect(service.inscrire({ ...compte, email: 'ADMIN@parkeasy.ma' })).rejects.toMatchObject({ code: 'email_utilise' });
});

test('deux conducteurs, une place : un seul réussit, et une seule place par conducteur', async () => {
  const [a, b] = await deuxPlacesLibres();
  const resultats = await Promise.allSettled([service.seGarer('u1', a), service.seGarer('u2', a)]);
  expect(resultats.map((r) => r.status)).toEqual(['fulfilled', 'rejected']);
  expect(resultats[1].reason.code).toBe('place_prise');
  await expect(service.seGarer('u1', b)).rejects.toMatchObject({ code: 'deja_gare' });
  await expect(service.liberer('u2')).rejects.toMatchObject({ code: 'pas_gare' });
});

test('une place ne contient jamais l’identité du conducteur', async () => {
  await service.inscrire(compte);
  const { uid } = await lire(service.ecouterUtilisateur);
  const [a] = await deuxPlacesLibres();
  await service.seGarer(uid, a);
  const texte = JSON.stringify(await place(a));
  expect(texte).not.toContain(uid);
  expect(texte).not.toContain('Salma');
});

test('4 h 30 sans réponse : à vérifier, puis confirmée par un autre', async () => {
  await service.inscrire(compte);
  const [a, b] = await deuxPlacesLibres();
  await service.seGarer('u1', a);
  await expect(service.confirmerEtat(a, 'libre')).rejects.toMatchObject({ code: 'verification_inutile' });
  const plusTard = Date.now() + 4.5 * HEURE + 1000;
  jest.spyOn(Date, 'now').mockReturnValue(plusTard);
  expect(etatEffectif(await place(a), plusTard)).toBe('a_verifier');
  await service.confirmerEtat(a, 'libre');
  expect((await place(a)).etat).toBe('libre');
  expect(await service.cloturer('u1')).toBe(true);
  await service.seGarer('u1', b);
});

test('une inscription ne donne jamais le rôle administrateur', async () => {
  await service.inscrire({ ...compte, role: 'admin' });
  expect((await lire(service.ecouterUtilisateur)).role).toBe('conducteur');
  await expect(service.corrigerEtat('N1-A-01', 'libre')).rejects.toMatchObject({ code: 'reserve_admin' });
});

test('administrateur : ajouter, modifier, désactiver, corriger', async () => {
  await service.connecter(admin());
  await service.ajouterPlace({ numero: 'n1-a-31', type: 'pmr' });
  expect(await place('N1-A-31')).toMatchObject({ type: 'pmr', etat: 'libre', active: true, zone: 'N1-A' });
  await expect(service.ajouterPlace({ numero: 'N1-A-31' })).rejects.toMatchObject({ code: 'numero_existe' });
  await service.modifierPlace('N1-A-31', { type: 'famille', indication: 'Au fond' });
  await service.activerPlace('N1-A-31', false);
  expect(await place('N1-A-31')).toMatchObject({ type: 'famille', indication: 'Au fond' });
  await expect(service.seGarer('u1', 'N1-A-31')).rejects.toMatchObject({ code: 'place_desactivee' });
});

test('aucune place ne change toute seule', async () => {
  jest.useFakeTimers(); // avant la création : on contrôle toutes les minuteries
  try {
    const local = creerServiceLocal();
    const recus = [];
    const arreter = local.ecouterZones((zones) => recus.push(zones));
    await local.cloturer('personne'); // attend la fin de la lecture
    await jest.advanceTimersByTimeAsync(10 * 60 * 1000);
    arreter();
    expect(recus).toHaveLength(1);
  } finally {
    jest.useRealTimers();
  }
});
