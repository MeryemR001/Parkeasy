// Lance le vrai service Firebase de l'application contre les vraies règles.
import { creerServiceParking } from '../../src/services/firebaseParking';
import { creerServiceLocal } from '../../src/services/serviceLocal';
import { baseDe, creerEnvironnement, ilYA, placeTest, remplir } from './outils';

// Le service local sert seulement à comparer les noms des fonctions : pas besoin du téléphone.
jest.mock('../../src/services/stockage', () => ({ lire: async (_cle, defaut) => defaut, ecrire: async () => {} }));
jest.mock('../../src/services/motDePasse', () => ({}));

let env, alice, bob, admin;

beforeAll(async () => { env = await creerEnvironnement('demo-service'); });
afterAll(() => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await remplir(env, {
    'users/admin': { nom: 'Admin', role: 'admin', creeLe: ilYA(100) },
    'places/N1-A-01': placeTest('N1-A-01'),
    'places/N1-A-02': placeTest('N1-A-02'),
    'places/N1-A-03': placeTest('N1-A-03', { etat: 'occupee', sessionId: 'vieux', confirmeLe: ilYA(300) }),
  });
  const pour = (uid) => creerServiceParking(baseDe(env, uid));
  [alice, bob, admin] = ['alice', 'bob', 'admin'].map(pour);
});

// Attend la première valeur qui convient dans un abonnement temps réel.
function attendre(ecouter, condition = () => true) {
  return new Promise((resolve, reject) => {
    const arreter = ecouter((valeur) => {
      if (condition(valeur)) { setTimeout(() => arreter()); resolve(valeur); }
    }, reject);
  });
}
const place = (id) => attendre((ok, ko) => alice.ecouterPlace(id, ok, ko));
const zoneA = (service) => (ok, ko) => service.ecouterZone('N1-A', ok, ko);

test('course : deux conducteurs, une place, un seul gagnant (10 fois)', async () => {
  for (let i = 0; i < 10; i += 1) {
    const resultats = await Promise.allSettled([alice.seGarer('alice', 'N1-A-01'), bob.seGarer('bob', 'N1-A-01')]);
    const perdants = resultats.filter((r) => r.status === 'rejected');
    expect(perdants).toHaveLength(1);
    expect(perdants[0].reason.code).toBe('place_prise');
    const gagnant = resultats[0].status === 'fulfilled' ? [alice, 'alice'] : [bob, 'bob'];
    await gagnant[0].liberer(gagnant[1]);
  }
});

test('un conducteur qui essaie deux places en même temps n’en obtient qu’une', async () => {
  const resultats = await Promise.allSettled([alice.seGarer('alice', 'N1-A-01'), alice.seGarer('alice', 'N1-A-02')]);
  expect(resultats.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
  const occupees = (await attendre(zoneA(bob))).filter((p) => p.etat === 'occupee' && p.id !== 'N1-A-03');
  expect(occupees).toHaveLength(1);
});

test('se garer, prolonger, libérer : tout le parcours', async () => {
  await alice.seGarer('alice', 'N1-A-01');
  await expect(alice.seGarer('alice', 'N1-A-02')).rejects.toMatchObject({ code: 'deja_gare' });
  await expect(bob.liberer('bob')).rejects.toMatchObject({ code: 'pas_gare' });
  await alice.prolonger('alice');
  await alice.liberer('alice');
  expect(await place('N1-A-01')).toMatchObject({ etat: 'libre', sessionId: null });
  const historique = await attendre((ok, ko) => alice.ecouterHistorique('alice', ok, ko), (h) => h.length);
  expect(historique[0].numero).toBe('N1-A-01');
});

test('le plan des autres se met à jour en temps réel', async () => {
  const vu = attendre(zoneA(bob), (places) => places.find((p) => p.id === 'N1-A-01').etat === 'occupee');
  await alice.seGarer('alice', 'N1-A-01');
  await vu;
});

test('l’administrateur libère : le stationnement est clôturé et archivé', async () => {
  await alice.seGarer('alice', 'N1-A-01');
  expect(await alice.cloturer('alice')).toBe(false);
  await admin.corrigerEtat('N1-A-01', 'libre');
  expect(await alice.cloturer('alice')).toBe(true);
  await alice.seGarer('alice', 'N1-A-02');
});

test('confirmer une place à vérifier, une seule fois', async () => {
  await bob.confirmerEtat('N1-A-03', 'libre');
  await expect(alice.confirmerEtat('N1-A-03', 'libre')).rejects.toMatchObject({ code: 'verification_inutile' });
});

test('les compteurs des autres suivent en temps réel', async () => {
  const libres = (n) => (zones) => zones['N1-A']?.libres.standard === n;
  await attendre(bob.ecouterZones, libres(2));
  const vu = attendre(bob.ecouterZones, libres(1));
  await alice.seGarer('alice', 'N1-A-01');
  await vu;
});

test('administration : créer les 240 places, ajouter, modifier, désactiver', async () => {
  await env.clearFirestore();
  // Une place existe déjà et elle est occupée : la création ne doit pas l'effacer.
  await remplir(env, {
    'users/admin': { nom: 'Admin', role: 'admin', creeLe: ilYA(1) },
    'places/N2-B-07': placeTest('N2-B-07', { etat: 'occupee', sessionId: 'sX' }),
  });
  await expect(bob.creerPlacesInitiales()).rejects.toMatchObject({ code: 'permission-denied' });
  await admin.creerPlacesInitiales();
  expect(await place('N2-B-07')).toMatchObject({ etat: 'occupee', sessionId: 'sX' });
  const zones = await attendre(alice.ecouterZones, (z) => Object.keys(z).length === 8);
  expect(Object.values(zones).map((z) => z.total)).toEqual(Array(8).fill(30));

  await admin.ajouterPlace({ numero: 'n1-a-31', type: 'pmr' });
  await expect(admin.ajouterPlace({ numero: 'N1-A-31' })).rejects.toMatchObject({ code: 'numero_existe' });
  await admin.modifierPlace('N1-A-31', { type: 'famille', indication: 'Au fond' });
  await admin.activerPlace('N1-A-31', false);
  expect(await place('N1-A-31')).toMatchObject({ zone: 'N1-A', type: 'famille', indication: 'Au fond', active: false });
  expect(await attendre(zoneA(alice), (l) => l.length === 31)).toHaveLength(31);
});

test('le service Firebase a toutes les fonctions du service local', () => {
  const { ecouterUtilisateur, inscrire, connecter, deconnecter, estLocal, ...parking } = creerServiceLocal();
  expect(Object.keys(alice).sort()).toEqual(Object.keys(parking).sort());
});
