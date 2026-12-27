// Connexion par e-mail et mot de passe.
import { useState } from 'react';
import Bouton from '../components/Bouton';
import CadreCompte from '../components/CadreCompte';
import Champ from '../components/Champ';
import MessageErreur from '../components/MessageErreur';
import { useAuth } from '../context/AuthContext';
import { useFormulaireCompte } from '../context/useFormulaireCompte';
import { validerConnexion } from '../services/regles';

export default function ConnexionScreen({ navigation }) {
  const { connecter } = useAuth();
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const { erreur, enCours, envoyer } = useFormulaireCompte(connecter, validerConnexion);

  return (
    <CadreCompte titre="ParkEasy" texte="Le parking du Morocco Mall">
      <Champ
        titre="Adresse e-mail"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
      />
      <Champ
        titre="Mot de passe"
        motDePasse
        value={motDePasse}
        onChangeText={setMotDePasse}
        autoCapitalize="none"
        autoComplete="current-password"
        onSubmitEditing={() => envoyer({ email, motDePasse })}
      />
      <MessageErreur texte={erreur} />
      <Bouton grand titre="Se connecter" enCours={enCours} onPress={() => envoyer({ email, motDePasse })} />
      <Bouton titre="Créer un compte" genre="discret" onPress={() => navigation.navigate('Inscription')} />
    </CadreCompte>
  );
}
