import { NIVEAU, rectPlace } from '../../src/services/geometrie';
import { DELAI_A_VERIFIER, DELAI_RAPPEL, LETTRES, PLACES_INITIALES, ZONES, idPlace } from '../../src/services/parkingConfig';
import {
  ETATS, additionnerZones, compterZone, etatEffectif, rappelNecessaire, stationnementValide,
  validerInscription, validerPlace, verifierConfirmation, verifierSeGarer,
} from '../../src/services/regles';

const T0 = 1_700_000_000_000;
const HEURE = 3600 * 1000;
const place = (changements) => ({
  id: 'N1-A-01', numero: 'N1-A-01', etat: 'libre', active: true, type: 'standard',
  sessionId: null, confirmeLe: T0, ...changements,
});
const codeDe = (action) => {
  try { action(); return null; } catch (e) { return e.code; }
};

test('les délais sont 4 h puis 4 h 30', () => {
  expect(DELAI_RAPPEL).toBe(4 * HEURE);
  expect(DELAI_A_VERIFIER).toBe(4.5 * HEURE);
});

test('une place occupée devient « à vérifier » après 4 h 30, pas avant', () => {
  const p = place({ etat: ETATS.OCCUPEE });
  expect(etatEffectif(p, T0 + 4.5 * HEURE)).toBe(ETATS.OCCUPEE);
  expect(etatEffectif(p, T0 + 4.5 * HEURE + 1)).toBe(ETATS.A_VERIFIER);
  expect(etatEffectif(place(), T0 + 100 * HEURE)).toBe(ETATS.LIBRE);
});

test('le rappel arrive à 4 h', () => {
  expect(rappelNecessaire(place(), T0 + 4 * HEURE - 1)).toBe(false);
  expect(rappelNecessaire(place(), T0 + 4 * HEURE)).toBe(true);
});

test('se garer : chaque refus a sa raison', () => {
  expect(codeDe(() => verifierSeGarer(place(), false))).toBeNull();
  expect(codeDe(() => verifierSeGarer(place(), true))).toBe('deja_gare');
  expect(codeDe(() => verifierSeGarer(place({ active: false }), false))).toBe('place_desactivee');
  expect(codeDe(() => verifierSeGarer(place({ etat: 'occupee' }), false))).toBe('place_prise');
  expect(codeDe(() => verifierSeGarer(place({ etat: 'a_verifier' }), false))).toBe('place_prise');
  expect(codeDe(() => verifierSeGarer(null, false))).toBe('place_introuvable');
});

test('on ne confirme que les places à vérifier', () => {
  const occupee = place({ etat: 'occupee' });
  expect(codeDe(() => verifierConfirmation(occupee, 'libre', T0 + HEURE))).toBe('verification_inutile');
  expect(codeDe(() => verifierConfirmation(occupee, 'libre', T0 + 5 * HEURE))).toBeNull();
  expect(codeDe(() => verifierConfirmation(place({ etat: 'a_verifier' }), 'a_verifier', T0))).toBe('etat_invalide');
});

test('un stationnement est valide seulement si la session correspond', () => {
  expect(stationnementValide({ sessionId: 's1' }, place({ sessionId: 's1' }))).toBe(true);
  expect(stationnementValide({ sessionId: 's1' }, place({ sessionId: 's2' }))).toBe(false);
  expect(stationnementValide(null, place())).toBe(false);
});

test('le compteur ignore les places désactivées et range les libres par type', () => {
  const places = [
    place(), place({ type: 'pmr' }), place({ active: false }),
    place({ etat: 'occupee', type: 'pmr' }), place({ etat: 'a_verifier', type: 'electrique' }),
  ];
  const zone = compterZone(places);
  expect(zone).toEqual({ total: 4, libres: { standard: 1, pmr: 1, electrique: 0, famille: 0 } });
  expect(additionnerZones([zone, zone])).toEqual({ total: 8, libres: 4 });
});

test('240 places valides et uniques : 30 par zone, tous les types partout', () => {
  expect(new Set(PLACES_INITIALES.map((p) => p.numero)).size).toBe(240);
  PLACES_INITIALES.forEach((p) => expect(validerPlace(p)).toEqual(p));
  ZONES.forEach((zone) => {
    const places = PLACES_INITIALES.filter((p) => p.zone === zone);
    expect(places).toHaveLength(30);
    expect(new Set(places.map((p) => p.type)).size).toBe(4);
  });
});

test('le plan : aucune place ne se chevauche ni ne sort du niveau', () => {
  const rects = LETTRES.flatMap((l) => Array.from({ length: 35 }, (_, i) => rectPlace(idPlace(`N1-${l}`, i + 1))));
  rects.forEach((a, i) => {
    expect(a.x >= 0 && a.y >= 0 && a.x + a.l <= NIVEAU.l && a.y + a.h <= NIVEAU.h).toBe(true);
    rects.slice(i + 1).forEach((b) => {
      expect(a.x < b.x + b.l && b.x < a.x + a.l && a.y < b.y + b.h && b.y < a.y + a.h).toBe(false);
    });
  });
});

test('formulaires : les erreurs sont détectées', () => {
  expect(validerPlace({ numero: ' n1-a-31 ' })).toMatchObject({ numero: 'N1-A-31', zone: 'N1-A' });
  ['12', 'N3-A-01', 'N1-E-01', 'N1-A-00', 'N1-A-36', 'N1-A-5'].forEach((numero) =>
    expect(codeDe(() => validerPlace({ numero }))).toBe('numero_invalide'),
  );
  expect(codeDe(() => validerPlace({ numero: 'N1-A-31', type: 'vip' }))).toBe('type_invalide');
  const bon = { nom: 'Lina', email: 'lina@test.fr', motDePasse: 'secret1', confirmation: 'secret1' };
  expect(codeDe(() => validerInscription(bon))).toBeNull();
  expect(codeDe(() => validerInscription({ ...bon, email: 'lina' }))).toBe('email_invalide');
  expect(codeDe(() => validerInscription({ ...bon, motDePasse: 'abc' }))).toBe('mot_de_passe_court');
  expect(codeDe(() => validerInscription({ ...bon, confirmation: 'autre' }))).toBe('mots_de_passe_differents');
});
