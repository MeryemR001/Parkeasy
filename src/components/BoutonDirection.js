// Le gros bouton « Y aller » : un panneau de direction, avec sa pointe et son liseré.
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useStyles, useTheme } from '../context/ThemeContext';
import { espaces, opacites, tailles, traits } from '../theme/theme';
import Icone from './Icone';
import Texte from './Texte';

const HAUTEUR = tailles.boutonGrand;
const POINTE = HAUTEUR * 0.42;

// Contour du panneau, en retrait de « marge » par rapport au bord.
function contour(largeur, marge) {
  const droite = largeur - POINTE;
  return `M${marge} ${marge} H${droite} L${largeur - marge * 1.4} ${HAUTEUR / 2} L${droite} ${HAUTEUR - marge} H${marge} Z`;
}

export default function BoutonDirection({ titre, detail, onPress }) {
  const { couleurs } = useTheme();
  const styles = useStyles(creerStyles);
  const [largeur, setLargeur] = useState(0);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${titre}, ${detail}`}
      onPress={onPress}
      onLayout={(e) => setLargeur(e.nativeEvent.layout.width)}
      style={({ pressed }) => [styles.bouton, pressed && { opacity: opacites.appuye }]}
    >
      {largeur > 0 && (
        <Svg width={largeur} height={HAUTEUR} style={styles.fond}>
          <Path d={contour(largeur, 0)} fill={couleurs.accent} />
          <Path d={contour(largeur, espaces.xs)} fill="none" stroke={couleurs.surAccent} strokeWidth={traits.moyen} />
        </Svg>
      )}
      <Icone nom="navigation-variant" couleur="surAccent" />
      <View style={styles.textes}>
        <Texte variante="action" couleur="surAccent" numberOfLines={1}>
          {titre}
        </Texte>
      </View>
    </Pressable>
  );
}

const creerStyles = () => ({
  bouton: {
    height: HAUTEUR,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaces.m,
    paddingLeft: espaces.xl,
    paddingRight: POINTE + espaces.s,
  },
  fond: { position: 'absolute', left: 0, top: 0 },
  textes: { flex: 1 },
});
