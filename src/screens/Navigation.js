// Navigation : comptes si personne n'est connecté, confirmation de l'e-mail, puis les onglets.
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useMemo } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icone from '../components/Icone';
import Texte from '../components/Texte';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { tailles, traits } from '../theme/theme';
import AccueilScreen from './AccueilScreen';
import AdministrationScreen from './AdministrationScreen';
import ConfirmationScreen from './ConfirmationScreen';
import ConnexionScreen from './ConnexionScreen';
import DetailPlaceScreen from './DetailPlaceScreen';
import HistoriqueScreen from './HistoriqueScreen';
import InscriptionScreen from './InscriptionScreen';
import MaPlaceScreen from './MaPlaceScreen';
import PlanScreen from './PlanScreen';
import ProfilScreen from './ProfilScreen';

const Pile = createNativeStackNavigator();
const Onglet = createBottomTabNavigator();

// Icône et titre d'un onglet.
const onglet = (titre, icone) => ({
  title: titre,
  tabBarAccessibilityLabel: `Onglet ${titre}`, // lu par les lecteurs d'écran
  tabBarIcon: ({ focused }) => <Icone nom={icone} couleur={focused ? 'accentTexte' : 'texteDoux'} />,
  tabBarLabel: ({ focused }) => (
    <Texte variante="onglet" couleur={focused ? 'accentTexte' : 'texteDoux'} maxFontSizeMultiplier={1} numberOfLines={1}>
      {titre}
    </Texte>
  ),
});

function Onglets() {
  const { couleurs } = useTheme();
  const marges = useSafeAreaInsets();
  return (
    <Onglet.Navigator
      screenOptions={{
        headerShown: false,
        tabBarLabelPosition: 'below-icon',
        tabBarItemStyle: { paddingHorizontal: 0 },
        tabBarStyle: {
          height: tailles.hauteurOnglets + marges.bottom,
          backgroundColor: couleurs.fond,
          borderTopColor: couleurs.surfaceHaute,
          borderTopWidth: traits.fin,
        },
      }}
    >
      <Onglet.Screen name="Accueil" component={AccueilScreen} options={onglet('Accueil', 'home-variant')} />
      <Onglet.Screen name="Plan" component={PlanScreen} options={onglet('Plan', 'map-outline')} />
      <Onglet.Screen name="MaPlace" component={MaPlaceScreen} options={onglet('Ma place', 'car')} />
      <Onglet.Screen name="Historique" component={HistoriqueScreen} options={onglet('Historique', 'history')} />
      <Onglet.Screen name="Profil" component={ProfilScreen} options={onglet('Profil', 'account')} />
    </Onglet.Navigator>
  );
}

export default function Navigation() {
  const { utilisateur, estAdmin } = useAuth();
  const { couleurs, estSombre } = useTheme();

  const theme = useMemo(() => {
    const base = estSombre ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: couleurs.accentTexte,
        background: couleurs.fond,
        card: couleurs.surface,
        text: couleurs.texte,
        border: couleurs.bordure,
      },
    };
  }, [couleurs, estSombre]);

  return (
    <NavigationContainer theme={theme} documentTitle={{ formatter: () => 'ParkEasy' }}>
      <Pile.Navigator screenOptions={{ headerShown: false }}>
        {utilisateur && !utilisateur.emailVerifie ? (
          <Pile.Screen name="Confirmation" component={ConfirmationScreen} />
        ) : utilisateur ? (
          <>
            <Pile.Screen name="Onglets" component={Onglets} />
            <Pile.Screen name="DetailPlace" component={DetailPlaceScreen} />
            {estAdmin && <Pile.Screen name="Administration" component={AdministrationScreen} />}
          </>
        ) : (
          <>
            <Pile.Screen name="Connexion" component={ConnexionScreen} />
            <Pile.Screen name="Inscription" component={InscriptionScreen} />
          </>
        )}
      </Pile.Navigator>
    </NavigationContainer>
  );
}
