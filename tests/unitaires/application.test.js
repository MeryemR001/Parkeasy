// Parcours dans l'application : inscription, accueil, plan, se garer, libérer, historique.
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import App from '../../App';

jest.mock('expo-font', () => ({ useFonts: () => [true, null], isLoaded: () => true, loadAsync: async () => {} }));

const toucher = (nom, role = 'button') => fireEvent.press(screen.getByRole(role, { name: nom }));
const ecrire = (champ, texte) => fireEvent.changeText(screen.getAllByLabelText(champ).at(-1), texte);

test('créer un compte, se garer, libérer, historique, déconnexion', async () => {
  await render(<App />);
  await screen.findByText('ParkEasy');
  expect(screen.queryByText(/démo|compte de test|admin@/i)).toBeNull();

  await toucher('Se connecter');
  expect(await screen.findByText(/adresse e-mail n’est pas valide/)).toBeTruthy();

  await toucher('Créer un compte');
  await ecrire('Nom (jamais montré aux autres)', 'Salma Idrissi');
  await ecrire('Adresse e-mail', 'salma@exemple.ma');
  await ecrire('Mot de passe (6 caractères minimum)', 'secret12');
  await ecrire('Confirmez le mot de passe', 'secret12');
  await toucher('Créer mon compte');

  expect(await screen.findByLabelText(/places libres sur 240/)).toBeTruthy();
  await toucher(/^Zone D, niveau 2/);
  await fireEvent(await screen.findByTestId('cadre-plan'), 'layout', { nativeEvent: { layout: { width: 390, height: 600 } } });
  await toucher('Voir tout le niveau');
  await toucher(/^Aller à la zone C/);
  expect(screen.getByRole('radio', { name: /^Zone C/ })).toBeChecked();
  await toucher(/^Zone D/, 'radio');

  await fireEvent.press((await screen.findAllByRole('button', { name: /^Place N2-D-\d\d, Libre/ }))[0]);
  await fireEvent.press(await screen.findByRole('button', { name: 'Me garer ici' }));
  expect(await screen.findByText(/Vous êtes garé ici/)).toBeTruthy();
  await toucher('Voir le chronomètre');
  await fireEvent.press(await screen.findByRole('button', { name: 'Libérer la place' }));
  expect(await screen.findByText('Vous n’êtes pas garé')).toBeTruthy();

  await toucher('Onglet Historique');
  expect(await screen.findByText('moins d’1 min')).toBeTruthy();
  await toucher('Onglet Profil');
  expect(await screen.findByText('Salma Idrissi')).toBeTruthy();
  expect(screen.queryByText('Administrer le parking')).toBeNull();
  await toucher('Se déconnecter');
  await waitFor(() => expect(screen.getByText('Créer un compte')).toBeTruthy());
});
