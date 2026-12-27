// Bouton rond avec une seule icône (retour, favori, afficher le mot de passe).
import { Pressable } from 'react-native';
import { opacites, tailles } from '../theme/theme';
import Icone from './Icone';

export default function BoutonIcone({ icone, label, couleur, onPress, selectionne }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: Boolean(selectionne) }}
      onPress={onPress}
      style={({ pressed }) => ({
        width: tailles.toucheMin,
        height: tailles.toucheMin,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? opacites.appuye : 1,
      })}
    >
      <Icone nom={icone} couleur={couleur} />
    </Pressable>
  );
}
