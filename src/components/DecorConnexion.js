// Décor de la connexion : une rangée de places vue du dessus. Le chemin se trace
// jusqu'à la place libre, et le panneau P s'y pose. Moins d'une seconde.
import { useEffect } from 'react';
import { View, useWindowDimensions } from 'react-native';
import Animated, { Easing, useAnimatedProps, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useStyles, useTheme } from '../context/ThemeContext';
import { durees, espaces, tailles, traits } from '../theme/theme';
import Logo from './Logo';
import { DessinVoiture } from './Voiture';

const TraceAnime = Animated.createAnimatedComponent(Path);
const COLONNES = 5;
const LIBRE = 2; // la place du milieu
const VOITURES = [0, 3, null, 4, 1]; // couleur de chaque voiture

export default function DecorConnexion() {
  const { width, height } = useWindowDimensions();
  const { couleurs: c } = useTheme();
  const styles = useStyles(creerStyles);
  const marges = useSafeAreaInsets();
  const reduire = useReducedMotion();
  const trace = useSharedValue(reduire ? 1 : 0);

  useEffect(() => {
    trace.value = withTiming(1, { duration: durees.trace, easing: Easing.out(Easing.cubic) });
  }, [trace]);

  const visible = Math.min(Math.max(height * tailles.decorPart, tailles.decorMin), tailles.decorMax);
  const hauteur = visible + marges.top;
  const allee = espaces.xxxl + espaces.s;
  const places = hauteur - allee; // hauteur des places
  // Les places du bord sortent de l'écran : la rangée paraît continuer.
  const pas = Math.min((width * 1.12) / COLONNES, tailles.placeLargeur);
  const gauche = (width - pas * COLONNES) / 2;
  const milieu = gauche + (LIBRE + 0.5) * pas;
  const panneau = Math.min(pas - espaces.l, tailles.placeLargeur);
  const basVoitures = places - espaces.s;

  const y = places + allee / 2;
  const arrivee = basVoitures + espaces.xs;
  const chemin = `M-10 ${y} H${milieu - 14} Q${milieu} ${y} ${milieu} ${y - 14} V${arrivee}`;
  const longueur = milieu + 10 + allee;
  const propsTrace = useAnimatedProps(() => ({ strokeDashoffset: longueur * (1 - trace.value) }));

  const lignes = Array.from({ length: COLONNES + 1 }, (_, i) => `M${gauche + i * pas} -10 V${places}`).join(' ');
  return (
    <View style={[styles.decor, { height: hauteur }]} aria-hidden>
      <Svg width={width} height={hauteur} style={styles.dessin}>
        <Path d={`M${gauche + LIBRE * pas} 0 H${gauche + (LIBRE + 1) * pas} V${places} H${gauche + LIBRE * pas} Z`} fill={c.placeLibre} />
        <Path d={lignes} stroke={c.marquage} strokeWidth={traits.epais} strokeLinecap="round" />
        <TraceAnime
          d={chemin} fill="none" stroke={c.accentTexte} strokeWidth={traits.peinture} strokeLinecap="round"
          strokeDasharray={[longueur, longueur]} animatedProps={propsTrace}
        />
      </Svg>
      {VOITURES.map((teinte, i) => (
        <View key={i} style={[styles.colonne, { left: gauche + i * pas, width: pas, height: basVoitures }]}>
          {teinte === null ? (
            <Logo taille={panneau} anime />
          ) : (
            <DessinVoiture hauteur={Math.min(((pas - espaces.l) * tailles.voitureLongueur) / tailles.voitureLargeur, places)} couleur={c.voitures[teinte]} />
          )}
        </View>
      ))}
    </View>
  );
}

const creerStyles = (c) => ({
  decor: { backgroundColor: c.sol, overflow: 'hidden' },
  dessin: { position: 'absolute' },
  colonne: { position: 'absolute', top: 0, alignItems: 'center', justifyContent: 'flex-end' },
});
