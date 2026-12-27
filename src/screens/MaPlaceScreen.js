// Écran 5 : ma place, chronomètre circulaire, réponse au rappel, libérer.
import { useState } from 'react';
import { View } from 'react-native';
import Bouton from '../components/Bouton';
import Chronometre from '../components/Chronometre';
import Ecran from '../components/Ecran';
import EtatVide, { Chargement } from '../components/EtatVide';
import PastilleEtat, { VISUELS } from '../components/PastilleEtat';
import Texte from '../components/Texte';
import { useParking } from '../context/ParkingContext';
import { useTheme } from '../context/ThemeContext';
import { formaterDate, formaterHeure } from '../services/format';
import { ETATS, etatEffectif, rappelNecessaire } from '../services/regles';
import { espaces, rayons } from '../theme/theme';

const TITRE = 'Ma place';

export default function MaPlaceScreen({ navigation }) {
  const { maPlace, stationnement, chargement, dernierePlace, maintenant, liberer, prolonger } = useParking();
  const { couleurs } = useTheme();
  const [enCours, setEnCours] = useState(null);

  async function lancer(nom, action) {
    setEnCours(nom);
    await action();
    setEnCours(null);
  }

  if (chargement) {
    return (
      <Ecran titre={TITRE}>
        <Chargement />
      </Ecran>
    );
  }
  if (!maPlace) {
    const derniere =
      dernierePlace &&
      `Dernière place : ${dernierePlace.numero}, quittée le ${formaterDate(dernierePlace.fin)} à ${formaterHeure(dernierePlace.fin)}.`;
    return (
      <Ecran titre={TITRE}>
        <EtatVide
          icone="car-off"
          titre="Vous n’êtes pas garé"
          texte={derniere ?? 'Choisissez une place libre sur le plan pour lancer le chronomètre.'}
          bouton="Voir le plan"
          onPress={() => navigation.navigate('Plan')}
        />
      </Ecran>
    );
  }

  const aVerifier = etatEffectif(maPlace, maintenant) === ETATS.A_VERIFIER;
  const rappel = aVerifier || rappelNecessaire(maPlace, maintenant);

  return (
    <Ecran titre={TITRE}>
      <View style={{ alignItems: 'center', gap: espaces.xs }}>
        <Texte variante="geant" maxFontSizeMultiplier={1}>
          {maPlace.numero}
        </Texte>
        <Texte couleur="texteDoux">Garé depuis {formaterHeure(stationnement.debut)}</Texte>
        {aVerifier && (
          <View>
            <PastilleEtat visuel={VISUELS.a_verifier} />
          </View>
        )}
      </View>

      <Chronometre debut={stationnement.debut} confirmeLe={maPlace.confirmeLe} />

      {rappel && (
        <View
          accessibilityRole="alert"
          style={{ backgroundColor: couleurs.aVerifierFond, borderRadius: rayons.l, padding: espaces.l, gap: espaces.m }}
        >
          <Texte variante="sousTitre" couleur="aVerifier">
            Êtes-vous toujours garé ?
          </Texte>
          <Texte>
            {aVerifier
              ? 'Sans réponse de votre part, la place est « à vérifier ». Les autres peuvent la signaler libre.'
              : 'Sans réponse dans les 30 minutes, la place sera « à vérifier ».'}
          </Texte>
          <Bouton
            titre="Oui, je suis toujours là"
            icone="check"
            enCours={enCours === 'prolonger'}
            desactive={enCours !== null}
            onPress={() => lancer('prolonger', prolonger)}
          />
        </View>
      )}

      <Bouton
        titre="Libérer la place"
        icone="car-arrow-left"
        genre="danger"
        enCours={enCours === 'liberer'}
        desactive={enCours !== null}
        onPress={() => lancer('liberer', () => liberer(maPlace.numero))}
      />
    </Ecran>
  );
}
