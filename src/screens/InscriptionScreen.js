// Écran 2 : création d'un compte conducteur.
import { useState } from 'react';
import Bouton from '../components/Bouton';
import CadreCompte from '../components/CadreCompte';
import Champ from '../components/Champ';
import MessageErreur from '../components/MessageErreur';
import { useAuth } from '../context/AuthContext';
import { useFormulaireCompte } from '../context/useFormulaireCompte';
import { validerInscription } from '../services/regles';

export default function InscriptionScreen({ navigation }) {
  const { inscrire } = useAuth();
  const [donnees, setDonnees] = useState({ nom: '', email: '', motDePasse: '', confirmation: '' });
  const { erreur, enCours, envoyer } = useFormulaireCompte(inscrire, validerInscription);
  const changer = (cle) => (valeur) => setDonnees({ ...donnees, [cle]: valeur });

  return (
    <CadreCompte titre="Créer un compte" texte="Il suffit d’un nom et d’une adresse e-mail.">
      <Champ titre="Nom (jamais montré aux autres)" value={donnees.nom} onChangeText={changer('nom')} autoComplete="name" maxLength={40} />
      <Champ
        titre="Adresse e-mail"
        value={donnees.email}
        onChangeText={changer('email')}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
      />
      <Champ
        titre="Mot de passe (6 caractères minimum)"
        motDePasse
        value={donnees.motDePasse}
        onChangeText={changer('motDePasse')}
        autoCapitalize="none"
        autoComplete="new-password"
      />
      <Champ
        titre="Confirmez le mot de passe"
        motDePasse
        value={donnees.confirmation}
        onChangeText={changer('confirmation')}
        autoCapitalize="none"
        autoComplete="new-password"
      />
      <MessageErreur texte={erreur} />
      <Bouton grand titre="Créer mon compte" enCours={enCours} onPress={() => envoyer(donnees)} />
      <Bouton titre="J’ai déjà un compte" genre="discret" onPress={navigation.goBack} />
    </CadreCompte>
  );
}
