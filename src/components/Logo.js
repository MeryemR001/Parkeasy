// Logo : un P dessiné d'un seul trait, comme un chemin qui mène à une place.
// Le point au milieu est la voiture arrivée.
import { useEffect } from 'react';
import Animated, { Easing, useAnimatedProps, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useTheme } from '../context/ThemeContext';
import { durees } from '../theme/theme';

const TraceAnime = Animated.createAnimatedComponent(Path);
const PointAnime = Animated.createAnimatedComponent(Circle);

// Dessin dans un carré de 100. Aussi utilisé pour fabriquer les icônes.
export const LOGO = { trace: 'M34 82 V20 H53 A20.5 20.5 0 0 1 53 61 H34', longueur: 164, epaisseur: 12.5, point: { x: 53, y: 40.5, r: 6.5 } };

// inverse : panneau blanc et P bleu, à poser sur un fond bleu. anime : le trait se dessine.
export default function Logo({ taille, inverse, anime }) {
  const { couleurs } = useTheme();
  const reduire = useReducedMotion();
  const fixe = !anime || reduire;
  const trace = useSharedValue(fixe ? 1 : 0);
  const point = useSharedValue(fixe ? 1 : 0);

  useEffect(() => {
    if (fixe) return;
    trace.value = withTiming(1, { duration: durees.trace, easing: Easing.out(Easing.cubic) });
    point.value = withDelay(durees.trace - durees.court, withTiming(1, { duration: durees.moyen }));
  }, [fixe, trace, point]);

  const propsTrace = useAnimatedProps(() => ({ strokeDashoffset: LOGO.longueur * (1 - trace.value) }));
  const propsPoint = useAnimatedProps(() => ({ r: LOGO.point.r * point.value }));
  const encre = inverse ? couleurs.panneau : couleurs.surPanneau;
  return (
    <Svg width={taille} height={taille} viewBox="0 0 100 100">
      <Rect width="100" height="100" rx="24" fill={inverse ? couleurs.surPanneau : couleurs.panneau} />
      <TraceAnime
        d={LOGO.trace}
        fill="none"
        stroke={encre}
        strokeWidth={LOGO.epaisseur}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={[LOGO.longueur, LOGO.longueur]}
        animatedProps={propsTrace}
      />
      <PointAnime cx={LOGO.point.x} cy={LOGO.point.y} fill={encre} animatedProps={propsPoint} />
    </Svg>
  );
}
