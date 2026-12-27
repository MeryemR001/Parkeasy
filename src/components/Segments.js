// Choix unique parmi quelques valeurs, par exemple le niveau ou la zone.
import { Pressable, View } from 'react-native';
import { useStyles } from '../context/ThemeContext';
import { espaces, opacites, rayons, tailles } from '../theme/theme';
import Texte from './Texte';

// choix : [{ id, titre, detail, label }]. discret : le choix actif est blanc au lieu de bleu.
export default function Segments({ choix, valeur, onChoisir, discret, style }) {
  const styles = useStyles(creerStyles);
  return (
    <View style={[styles.rangee, style]} accessibilityRole="radiogroup">
      {choix.map(({ id, titre, detail, label }) => {
        const choisi = id === valeur;
        return (
          <Pressable
            key={id}
            accessibilityRole="radio"
            accessibilityLabel={label}
            accessibilityState={{ checked: choisi }}
            aria-checked={choisi}
            onPress={() => onChoisir(id)}
            style={({ pressed }) => [styles.segment, choisi && (discret ? styles.choisiDiscret : styles.choisi), pressed && { opacity: opacites.appuye }]}
          >
            <Texte variante="sousTitre" couleur={choisi && !discret ? 'surAccent' : 'texte'} maxFontSizeMultiplier={1}>
              {titre}
            </Texte>
            {detail !== undefined && (
              <Texte variante="petit" couleur={choisi ? 'surAccent' : 'texteDoux'} maxFontSizeMultiplier={1} numberOfLines={1}>
                {detail}
              </Texte>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const creerStyles = (c) => ({
  rangee: { flexDirection: 'row', gap: espaces.xs, padding: espaces.xs, borderRadius: rayons.m, backgroundColor: c.surface },
  segment: {
    flex: 1,
    minHeight: tailles.toucheMin,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: rayons.m - espaces.xs,
  },
  choisi: { backgroundColor: c.accent },
  choisiDiscret: { backgroundColor: c.fond },
});
