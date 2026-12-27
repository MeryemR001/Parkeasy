// Affiché après l'inscription tant que l'adresse e-mail n'est pas confirmée (avec Firebase seulement).
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import Bouton from '../components/Bouton';
import CadreCompte from '../components/CadreCompte';
import MessageErreur from '../components/MessageErreur';
import Texte from '../components/Texte';
import { useAuth } from '../context/AuthContext';
import { useFormulaireCompte } from '../context/useFormulaireCompte';

const rienAValider = () => {};

export default function ConfirmationScreen() {
  const { utilisateur, verifierEmail, renvoyerEmail, annulerInscription } = useAuth();
  const [renvoye, setRenvoye] = useState(false);
  const verification = useFormulaireCompte(verifierEmail, rienAValider);
  const renvoi = useFormulaireCompte(async () => {
    setRenvoye(false);
    await renvoyerEmail();
    setRenvoye(true);
  }, rienAValider);

  // Au retour de la boîte mail, on vérifie sans attendre le bouton.
  useEffect(() => {
    const abonnement = AppState.addEventListener('change', (etat) => {
      if (etat === 'active') verifierEmail().catch(() => {});
    });
    return () => abonnement.remove();
  }, [verifierEmail]);

  return (
    <CadreCompte
      titre="Confirmez votre e-mail"
      texte={`Ouvrez le lien envoyé à ${utilisateur?.email}, puis revenez ici. Votre compte sera créé après cette confirmation. Regardez aussi dans les spams.`}
    >
      <MessageErreur texte={verification.erreur ?? renvoi.erreur} />
      {renvoye && <Texte accessibilityLiveRegion="polite">Un nouvel e-mail est envoyé.</Texte>}
      <Bouton grand titre="J’ai confirmé mon e-mail" enCours={verification.enCours} onPress={() => verification.envoyer()} />
      <Bouton titre="Renvoyer l’e-mail" genre="secondaire" enCours={renvoi.enCours} onPress={() => renvoi.envoyer()} />
      <Bouton titre="Utiliser une autre adresse" genre="discret" onPress={() => annulerInscription().catch(() => {})} />
    </CadreCompte>
  );
}
