// Point d'entrée : polices, contextes et navigation.
import { Figtree_400Regular } from '@expo-google-fonts/figtree/400Regular';
import { Figtree_600SemiBold } from '@expo-google-fonts/figtree/600SemiBold';
import { Lexend_600SemiBold } from '@expo-google-fonts/lexend/600SemiBold';
import { Lexend_700Bold } from '@expo-google-fonts/lexend/700Bold';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Chargement } from './src/components/EtatVide';
import MessageFlottant from './src/components/MessageFlottant';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { ParkingProvider } from './src/context/ParkingContext';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import Navigation from './src/screens/Navigation';

function Contenu() {
  const { couleurs, estSombre, pret } = useTheme();
  const { chargement } = useAuth();
  const [policesPretes, erreurPolices] = useFonts({
    Figtree_400Regular,
    Figtree_600SemiBold,
    Lexend_600SemiBold,
    Lexend_700Bold,
  });
  // Si les polices échouent, l'application marche avec celles du téléphone.
  const enAttente = !pret || chargement || (!policesPretes && !erreurPolices);
  return (
    <View style={{ flex: 1, backgroundColor: couleurs.fond }}>
      <StatusBar style={estSombre ? 'light' : 'dark'} />
      {enAttente ? <Chargement texte="Ouverture de ParkEasy…" /> : <Navigation />}
      {!enAttente && <MessageFlottant />}
    </View>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <AuthProvider>
            <ParkingProvider>
              <Contenu />
            </ParkingProvider>
          </AuthProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
