// Erreur affichée dans un formulaire. Rien ne s'affiche s'il n'y a pas d'erreur.
import { View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { espaces, rayons } from '../theme/theme';
import Icone from './Icone';
import Texte from './Texte';

export default function MessageErreur({ texte }) {
  const { couleurs } = useTheme();
  if (!texte) return null;
  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: espaces.s,
        padding: espaces.m,
        borderRadius: rayons.m,
        backgroundColor: couleurs.erreurFond,
      }}
    >
      <Icone nom="alert-circle" couleur="erreur" />
      <Texte couleur="erreur" style={{ flex: 1 }}>
        {texte}
      </Texte>
    </View>
  );
}
