// Le bouton « Créer les 240 places » reste visible tant que le parking est incomplet.
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ThemeProvider } from '../../src/context/ThemeContext';
import AdministrationScreen from '../../src/screens/AdministrationScreen';
import { PLACES_INITIALES, ZONES } from '../../src/services/parkingConfig';

const mockParking = { maintenant: Date.now(), creerPlacesInitiales: jest.fn(async () => true) };
jest.mock('../../src/context/AuthContext', () => ({ useAuth: () => ({ estAdmin: true }) }));
jest.mock('../../src/context/ParkingContext', () => ({ useParking: () => mockParking }));
jest.mock('@react-navigation/native', () => ({ useNavigation: () => ({ goBack: () => {} }) }));

const place = { ...PLACES_INITIALES[0], id: 'N1-A-01', active: true, etat: 'libre', sessionId: null, confirmeLe: Date.now() };
const bouton = () => screen.queryByRole('button', { name: 'Créer les 240 places' });
const afficher = () => render(<ThemeProvider><AdministrationScreen /></ThemeProvider>);

test('une place ajoutée à la main ne cache pas le bouton', async () => {
  Object.assign(mockParking, { places: [place], zones: { 'N1-A': { total: 1, libres: {} } } });
  await afficher();
  await fireEvent.press(bouton());
  expect(mockParking.creerPlacesInitiales).toHaveBeenCalledTimes(1);
});

test('parking complet, même avec une place désactivée : pas de bouton', async () => {
  const zones = Object.fromEntries(ZONES.map((id) => [id, { total: 29, libres: {} }]));
  Object.assign(mockParking, { places: [place], zones });
  await afficher();
  expect(screen.getByText('N1-A-01')).toBeTruthy();
  expect(bouton()).toBeNull();
});
