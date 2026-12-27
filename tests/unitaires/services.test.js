import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { lienItineraire } from '../../src/services/adresse';
import { ErreurApp, messageErreur } from '../../src/services/erreurs';
import { formaterChrono, formaterDuree } from '../../src/services/format';
import { PARKING } from '../../src/services/parkingConfig';
import { programmerRappel } from '../../src/services/rappel';
import { ecrireFavoris, lireFavoris, lireTheme } from '../../src/services/stockage';
import { themes } from '../../src/theme/theme';

test('formats', () => {
  expect(formaterChrono(3725000)).toBe('01:02:05');
  expect(formaterDuree(3725000)).toBe('1 h 02');
  expect(formaterDuree(20000)).toBe('moins d’1 min');
});

test('« Y aller » ouvre l’itinéraire vers le parking', () => {
  expect(lienItineraire()).toContain('google.com/maps/dir');
  expect(lienItineraire()).toContain(`destination=${PARKING.latitude},${PARKING.longitude}`);
});

test('les erreurs Firebase deviennent des messages en français', () => {
  expect(messageErreur({ code: 'auth/invalid-credential' })).toMatch(/incorrect/);
  expect(messageErreur({ code: 'unavailable' })).toMatch(/connexion/);
  expect(messageErreur(new ErreurApp('place_prise'))).toMatch(/Trop tard/);
  expect(messageErreur(new Error('?'))).toMatch(/Réessayez/);
});

test('rappel local programmé 4 h après, un seul à la fois', async () => {
  expect(await programmerRappel('A1', Date.now())).toBe(true);
  expect(Notifications.cancelAllScheduledNotificationsAsync).toHaveBeenCalled();
  const { trigger } = Notifications.scheduleNotificationAsync.mock.calls[0][0];
  expect(Math.abs(trigger.seconds - 4 * 3600)).toBeLessThanOrEqual(1);
});

test('favoris par utilisateur ; une donnée abîmée ne bloque rien', async () => {
  await ecrireFavoris('u1', ['A1']);
  expect(await lireFavoris('u1')).toEqual(['A1']);
  expect(await lireFavoris('u2')).toEqual([]);
  await AsyncStorage.setItem('parkeasy.theme', '{cassé');
  expect(await lireTheme()).toBe('clair');
});

// Contraste WCAG : 4,5 au minimum pour un texte.
function contraste(a, b) {
  const luminance = (hex) => {
    const [r, v, bl] = [1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * v + 0.0722 * bl;
  };
  const [clair, fonce] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (clair + 0.05) / (fonce + 0.05);
}

test.each(Object.values(themes))('contraste suffisant : thème $nom', (t) => {
  const couples = [
    ['texte', 'fond'], ['texte', 'surface'], ['texte', 'surfaceHaute'], ['texteDoux', 'fond'],
    ['texteDoux', 'surface'], ['texteDoux', 'surfaceHaute'], ['surAccent', 'accent'],
    ['accentTexte', 'fond'], ['accentTexte', 'surface'], ['accentTexte', 'surfaceHaute'],
    ['libre', 'placeLibre'], ['libre', 'surface'], ['occupee', 'fond'], ['occupee', 'surface'], ['aVerifier', 'aVerifierFond'],
    ['aVerifier', 'placeOccupee'], ['horsService', 'sol'], ['erreur', 'erreurFond'], ['erreur', 'fond'],
    ['texteDoux', 'placeOccupee'], ['texte', 'placeOccupee'], ['accentTexte', 'placeOccupee'], ['surMur', 'mur'],
    ['surSignal', 'signalLibre'], ['surSignal', 'signalOccupee'], ['surSignal', 'signalAVerifier'],
    ['surSignal', 'signalHorsService'], ['surPanneau', 'panneau'], ['surPanneauDoux', 'panneau'], ['surBoutonPanneau', 'boutonPanneau'],
  ];
  const faibles = couples
    .map(([a, b]) => [`${a}/${b}`, contraste(t[a], t[b])])
    .filter(([, c]) => c < 4.5);
  expect(faibles).toEqual([]);
});
