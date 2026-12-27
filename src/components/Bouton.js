// Bouton avec icône et état de chargement.
// Genres : principal, secondaire, discret, danger, et « panneau » (blanc, sur fond bleu).
// grand : l'action principale de l'écran.
import { ActivityIndicator, Pressable } from 'react-native';
import { useStyles, useTheme } from '../context/ThemeContext';
import { espaces, opacites, rayons, tailles, traits } from '../theme/theme';
import Icone from './Icone';
import Texte from './Texte';

const COULEUR_TEXTE = {
  principal: 'surAccent', secondaire: 'accentTexte', discret: 'accentTexte', danger: 'texte', panneau: 'surBoutonPanneau',
};

export default function Bouton({ titre, icone, genre = 'principal', grand, onPress, enCours, desactive, style }) {
  const { couleurs } = useTheme();
  const styles = useStyles(creerStyles);
  const bloque = desactive || enCours;
  const couleur = COULEUR_TEXTE[genre];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={titre}
      accessibilityState={{ disabled: Boolean(bloque), busy: Boolean(enCours) }}
      disabled={bloque}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        grand && styles.grand,
        styles[genre],
        pressed && { opacity: opacites.appuye },
        bloque && { opacity: opacites.inactif },
        style,
      ]}
    >
      {enCours ? (
        <ActivityIndicator color={couleurs[couleur]} />
      ) : (
        icone && <Icone nom={icone} couleur={couleur} />
      )}
      <Texte variante={grand ? 'action' : 'corpsFort'} couleur={couleur} centre style={styles.titre}>
        {titre}
      </Texte>
    </Pressable>
  );
}

const creerStyles = (c) => ({
  base: {
    minHeight: tailles.toucheMin + espaces.xs,
    borderRadius: rayons.m,
    paddingHorizontal: espaces.l,
    paddingVertical: espaces.m,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: espaces.s,
  },
  grand: { minHeight: tailles.boutonGrand, borderRadius: rayons.l },
  titre: { flexShrink: 1 },
  principal: { backgroundColor: c.accent },
  secondaire: { backgroundColor: c.surface },
  discret: {},
  danger: { borderWidth: traits.moyen, borderColor: c.bordure },
  panneau: { backgroundColor: c.boutonPanneau },
});
