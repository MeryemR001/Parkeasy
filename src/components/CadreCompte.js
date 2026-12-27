// Cadre commun à la connexion et à l'inscription : décor, titre, puis formulaire.
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useStyles } from '../context/ThemeContext';
import { espaces, tailles } from '../theme/theme';
import DecorConnexion from './DecorConnexion';
import Texte from './Texte';

export default function CadreCompte({ titre, texte, children }) {
  const styles = useStyles(creerStyles);
  return (
    <SafeAreaView style={styles.fond} edges={['left', 'right', 'bottom']}>
      <KeyboardAvoidingView style={styles.fond} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled">
          <DecorConnexion />
          <View style={styles.formulaire}>
            <View style={styles.entete}>
              <Texte variante="marque" accessibilityRole="header">
                {titre}
              </Texte>
              <Texte couleur="texteDoux">{texte}</Texte>
            </View>
            {children}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const creerStyles = (c) => ({
  fond: { flex: 1, backgroundColor: c.fond },
  formulaire: {
    width: '100%',
    maxWidth: tailles.largeurMax,
    alignSelf: 'center',
    paddingHorizontal: espaces.xl,
    paddingVertical: espaces.xl,
    gap: espaces.l,
  },
  entete: { gap: espaces.xs },
});
