// Icône du thème. La liste des noms : https://icons.expo.fyi (MaterialCommunityIcons)
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useTheme } from '../context/ThemeContext';
import { tailles } from '../theme/theme';

export default function Icone({ nom, taille = tailles.iconeM, couleur = 'texte', style }) {
  const { couleurs } = useTheme();
  return <MaterialCommunityIcons name={nom} size={taille} color={couleurs[couleur]} style={style} />;
}
