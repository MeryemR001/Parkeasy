// Chronomètre circulaire : l'anneau se remplit pendant les 4 heures avant le rappel.
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useTheme } from '../context/ThemeContext';
import { formaterChrono, formaterDuree } from '../services/format';
import { DELAI_RAPPEL } from '../services/parkingConfig';
import { espaces, tailles } from '../theme/theme';
import Texte from './Texte';

const TAILLE = tailles.chrono;
const RAYON = (TAILLE - tailles.chronoTrait) / 2;
const TOUR = 2 * Math.PI * RAYON;

export default function Chronometre({ debut, confirmeLe }) {
  const { couleurs } = useTheme();
  const [maintenant, setMaintenant] = useState(Date.now());

  useEffect(() => {
    const minuterie = setInterval(() => setMaintenant(Date.now()), 1000);
    return () => clearInterval(minuterie);
  }, []);

  const restant = confirmeLe + DELAI_RAPPEL - maintenant;
  const progres = Math.min(1, Math.max(0, 1 - restant / DELAI_RAPPEL));
  const couleur = restant > 0 ? 'accentTexte' : 'aVerifier';

  return (
    <View
      accessible
      accessibilityLabel={`Garé depuis ${formaterDuree(maintenant - debut)}`}
      style={{ width: TAILLE, height: TAILLE, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' }}
    >
      <Svg width={TAILLE} height={TAILLE} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle
          cx={TAILLE / 2} cy={TAILLE / 2} r={RAYON} fill="none"
          stroke={couleurs.surfaceHaute} strokeWidth={tailles.chronoTrait}
        />
        <Circle
          cx={TAILLE / 2} cy={TAILLE / 2} r={RAYON} fill="none"
          stroke={couleurs[couleur]} strokeWidth={tailles.chronoTrait} strokeLinecap="round"
          strokeDasharray={[TOUR, TOUR]} strokeDashoffset={TOUR * (1 - progres)}
        />
      </Svg>
      <Texte variante="chrono" maxFontSizeMultiplier={1} style={{ fontVariant: ['tabular-nums'] }}>
        {formaterChrono(maintenant - debut)}
      </Texte>
      <Texte variante="petit" couleur={restant > 0 ? 'texteDoux' : 'aVerifier'} style={{ marginTop: espaces.xs }}>
        {restant > 0 ? `Rappel dans ${formaterDuree(restant)}` : 'Répondez au rappel'}
      </Texte>
    </View>
  );
}
