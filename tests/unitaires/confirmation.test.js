// Écran de confirmation de l'e-mail, avec un faux service de comptes.
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ThemeProvider } from '../../src/context/ThemeContext';
import ConfirmationScreen from '../../src/screens/ConfirmationScreen';
import { ErreurApp } from '../../src/services/erreurs';

const mockAuth = {
  utilisateur: { email: 'lina@exemple.ma' },
  verifierEmail: jest.fn(async () => { throw new ErreurApp('email_non_confirme'); }),
  renvoyerEmail: jest.fn(async () => {}),
  annulerInscription: jest.fn(async () => {}),
};
jest.mock('../../src/context/AuthContext', () => ({ useAuth: () => mockAuth }));

test('confirmer, renvoyer, changer d’adresse', async () => {
  await render(<ThemeProvider><ConfirmationScreen /></ThemeProvider>);
  expect(await screen.findByText(/lina@exemple\.ma/)).toBeTruthy();
  const toucher = (name) => fireEvent.press(screen.getByRole('button', { name }));
  await toucher('J’ai confirmé mon e-mail');
  expect(await screen.findByText(/pas encore confirmé/)).toBeTruthy();
  await toucher('Renvoyer l’e-mail');
  expect(await screen.findByText('Un nouvel e-mail est envoyé.')).toBeTruthy();
  await toucher('Utiliser une autre adresse');
  expect(mockAuth.annulerInscription).toHaveBeenCalled();
});
