// Texte de l'application : une variante de theme.js et une couleur du thème.
import { Text } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { tailles, textes } from '../theme/theme';

export default function Texte({ variante = 'corps', couleur = 'texte', centre, style, ...reste }) {
  const { couleurs } = useTheme();
  return (
    <Text
      maxFontSizeMultiplier={tailles.textePlafond}
      style={[textes[variante], { color: couleurs[couleur] }, centre && { textAlign: 'center' }, style]}
      {...reste}
    />
  );
}
