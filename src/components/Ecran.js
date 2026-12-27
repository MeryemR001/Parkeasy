// Base des écrans : marges, titre, réseau et défilement.
import { useNavigation } from '@react-navigation/native';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useParking } from '../context/ParkingContext';
import { useStyles } from '../context/ThemeContext';
import { espaces, rayons, tailles, traits } from '../theme/theme';
import BoutonIcone from './BoutonIcone';
import Icone from './Icone';
import Texte from './Texte';

export default function Ecran({ titre, retour, action, children }) {
  const styles = useStyles(creerStyles);
  const navigation = useNavigation();
  // Les écrans avec onglets n'ont pas besoin de marge en bas.
  const bords = retour ? ['top', 'left', 'right', 'bottom'] : ['top', 'left', 'right'];
  return (
    <SafeAreaView style={styles.fond} edges={bords}>
      <KeyboardAvoidingView style={styles.plein} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.entete}>
          {retour && (
            <View style={styles.boutonGauche}>
              <BoutonIcone icone="arrow-left" label="Retour" onPress={navigation.goBack} />
            </View>
          )}
          <Texte variante="titre" accessibilityRole="header" numberOfLines={1} style={styles.titre}>
            {titre}
          </Texte>
          {action && <View style={styles.boutonDroit}>{action}</View>}
        </View>
        <BandeauReseau />
        <ScrollView contentContainerStyle={styles.contenu} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function BandeauReseau() {
  const { estLocal, horsLigne } = useParking();
  const styles = useStyles(creerStyles);
  if (!horsLigne) return null;
  return (
    <View style={styles.reseau} accessibilityRole="alert">
      <Icone nom="wifi-off" couleur="fond" taille={tailles.iconeS} />
      <Texte variante="petit" couleur="fond" style={styles.titre}>
        {estLocal
          ? 'Pas de connexion : seule la recherche d’adresse est indisponible.'
          : 'Pas de connexion : l’état affiché peut être ancien.'}
      </Texte>
    </View>
  );
}

const creerStyles = (c) => ({
  fond: { flex: 1, backgroundColor: c.fond },
  plein: { flex: 1 },
  entete: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaces.s,
    minHeight: tailles.toucheMin,
    paddingHorizontal: espaces.l,
    paddingVertical: espaces.s,
    width: '100%',
    maxWidth: tailles.largeurMax,
    alignSelf: 'center',
  },
  titre: { flex: 1 },
  // Les icônes sont centrées dans 48 points : on les rapproche du bord.
  boutonGauche: { marginLeft: -espaces.m, marginRight: -espaces.s },
  boutonDroit: { marginRight: -espaces.m },
  reseau: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaces.s,
    backgroundColor: c.texte,
    paddingHorizontal: espaces.l,
    paddingVertical: espaces.s,
  },
  contenu: {
    flexGrow: 1,
    width: '100%',
    maxWidth: tailles.largeurMax,
    alignSelf: 'center',
    paddingHorizontal: espaces.l,
    paddingTop: espaces.s,
    paddingBottom: espaces.xxl,
    gap: espaces.l,
  },
});
