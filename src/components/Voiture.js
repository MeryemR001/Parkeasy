// Voiture vue du dessus. Elle entre dans la place à l'arrivée et ressort au départ.
import { memo, useEffect, useRef, useState } from 'react';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Path, Rect } from 'react-native-svg';
import { useTheme } from '../context/ThemeContext';
import { durees, tailles } from '../theme/theme';

const { voitureLargeur, voitureLongueur } = tailles;

// Un stationnement garde toujours la même couleur de voiture.
function couleurVoiture(place, couleurs) {
  const code = [...(place.sessionId ?? place.id)].reduce((s, lettre) => (s * 31 + lettre.charCodeAt(0) * 17) % 9973, 7);
  return couleurs.voitures[((code * code) % 9973) % couleurs.voitures.length];
}

export const DessinVoiture = memo(function DessinVoiture({ hauteur, couleur }) {
  const { couleurs: c } = useTheme();
  const trait = { stroke: c.contourVoiture, strokeWidth: 1.4 };
  return (
    <Svg width={(hauteur * voitureLargeur) / voitureLongueur} height={hauteur} viewBox={`0 0 ${voitureLargeur} ${voitureLongueur}`}>
      {/* rétroviseurs, carrosserie */}
      <Path d="M6 27 L1.5 29 Q0.8 32 3 32 H6 Z M38 27 L42.5 29 Q43.2 32 41 32 H38 Z" fill={couleur} {...trait} />
      <Path d="M14 1.5 H30 Q39 2.5 39.5 15 V69 Q39 81 30 82.5 H14 Q5 81 4.5 69 V15 Q5 2.5 14 1.5 Z" fill={couleur} {...trait} />
      {/* pare-brise, vitres, lunette arrière */}
      <Path d="M8.5 29 Q22 20.5 35.5 29 L32 39.5 Q22 35.5 12 39.5 Z" fill={c.vitre} />
      <Path d="M8 34 L10.5 42 V56 L8 61 Z M36 34 L33.5 42 V56 L36 61 Z" fill={c.vitre} />
      <Path d="M12 60.5 Q22 63 32 60.5 L34.5 68.5 Q22 72.5 9.5 68.5 Z" fill={c.vitre} />
      {/* phares devant, feux derrière */}
      <Path d="M8 9 Q9 5 14 4.5 L13 8 Z M36 9 Q35 5 30 4.5 L31 8 Z" fill={c.phare} {...trait} strokeWidth={0.8} />
      <Rect x="8" y="77" width="8" height="2.6" rx="1.3" fill={c.feu} />
      <Rect x="28" y="77" width="8" height="2.6" rx="1.3" fill={c.feu} />
    </Svg>
  );
});

// sens = 1 : l'allée est en bas ; sens = -1 : l'allée est en haut.
export default function Voiture({ place, presente, estMienne, hauteur, sens = 1, couleurFixe }) {
  const { couleurs } = useTheme();
  const [visible, setVisible] = useState(presente);
  const recul = useSharedValue(presente ? 0 : 1); // 0 = garée, 1 = dans l'allée
  const couleur = couleurFixe ?? (estMienne ? couleurs.maVoiture : couleurVoiture(place, couleurs));
  // Au départ, la session est déjà effacée : on garde la dernière couleur.
  const derniereCouleur = useRef(couleur);

  useEffect(() => {
    if (presente) {
      derniereCouleur.current = couleur;
      setVisible(true);
      recul.value = withTiming(0, { duration: durees.voiture, easing: Easing.out(Easing.cubic) });
    } else {
      recul.value = withTiming(1, { duration: durees.voiture, easing: Easing.in(Easing.cubic) }, (fini) => {
        if (fini) scheduleOnRN(setVisible, false);
      });
    }
  }, [presente, couleur, recul]);

  const styleAnime = useAnimatedStyle(() => ({
    opacity: 1 - recul.value ** 3,
    transform: [{ translateY: recul.value * hauteur * sens }, { rotate: sens === 1 ? '0deg' : '180deg' }],
  }));

  if (!visible && !presente) return null;
  return (
    <Animated.View style={[{ pointerEvents: 'none' }, styleAnime]}>
      <DessinVoiture hauteur={hauteur} couleur={presente ? couleur : derniereCouleur.current} />
    </Animated.View>
  );
}
