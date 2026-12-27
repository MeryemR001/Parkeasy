// Bouton à cocher en forme de pastille : filtres du plan et options d'une place.
import { Pressable } from 'react-native';
import { useStyles } from '../context/ThemeContext';
import { espaces, opacites, rayons, tailles, traits } from '../theme/theme';
import Icone from './Icone';
import Texte from './Texte';

export default function Puce({ titre, icone, choisie, onPress }) {
  const styles = useStyles(creerStyles);
  const couleur = choisie ? 'surAccent' : 'texte';
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={titre}
      accessibilityState={{ checked: choisie }}
      aria-checked={choisie}
      onPress={onPress}
      style={({ pressed }) => [styles.puce, choisie && styles.choisie, pressed && { opacity: opacites.appuye }]}
    >
      <Icone nom={choisie ? 'check' : icone} taille={tailles.iconeS} couleur={couleur} />
      <Texte variante="corpsFort" couleur={couleur}>
        {titre}
      </Texte>
    </Pressable>
  );
}

const creerStyles = (c) => ({
  puce: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaces.s,
    minHeight: tailles.toucheMin,
    paddingHorizontal: espaces.m,
    borderRadius: rayons.m,
    borderWidth: traits.moyen,
    borderColor: c.bordure,
    backgroundColor: c.fond,
  },
  choisie: { backgroundColor: c.accent, borderColor: c.accent },
});
