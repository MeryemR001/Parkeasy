// Accueil : combien de places libres, où, et le bouton pour en trouver une.
import { StatusBar } from 'expo-status-bar';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Bouton from '../components/Bouton';
import Compteur from '../components/Compteur';
import DecorAccueil from '../components/DecorAccueil';
import Ecran, { BandeauReseau } from '../components/Ecran';
import EtatVide, { Chargement } from '../components/EtatVide';
import Logo from '../components/Logo';
import NiveauResume from '../components/NiveauResume';
import Texte from '../components/Texte';
import { useAuth } from '../context/AuthContext';
import { useParking } from '../context/ParkingContext';
import { useStyles } from '../context/ThemeContext';
import { NIVEAUX, PARKING } from '../services/parkingConfig';
import { additionnerZones, sommeLibres } from '../services/regles';
import { espaces, rayons, tailles } from '../theme/theme';

export default function AccueilScreen({ navigation }) {
  const { zones, erreur, reessayer, maPlace, choisirZone } = useParking();
  const { estAdmin } = useAuth();
  const styles = useStyles(creerStyles);
  const marges = useSafeAreaInsets();

  if (erreur) {
    return (
      <Ecran titre={PARKING.nom}>
        <EtatVide icone="cloud-alert" titre="Parking indisponible" texte={erreur} bouton="Réessayer" onPress={reessayer} />
      </Ecran>
    );
  }
  if (!zones) {
    return (
      <Ecran titre={PARKING.nom}>
        <Chargement texte="Comptage des places…" />
      </Ecran>
    );
  }
  const { total, libres } = additionnerZones(Object.values(zones));
  if (total === 0) {
    return (
      <Ecran titre={PARKING.nom}>
        <EtatVide
          icone="parking"
          titre="Le parking n’a pas encore de places"
          texte={estAdmin ? 'Ajoutez les places depuis l’administration.' : 'Un administrateur doit d’abord les ajouter.'}
          bouton={estAdmin ? 'Ouvrir l’administration' : undefined}
          onPress={() => navigation.navigate('Administration')}
        />
      </Ecran>
    );
  }

  function ouvrirZone(zone) {
    choisirZone(zone);
    navigation.navigate('Plan');
  }
  // Étape 1 : ouvre la zone qui a le plus de places. L'écran « Trouver une place » le remplacera.
  const meilleure = Object.keys(zones).sort((a, b) => sommeLibres(zones[b]) - sommeLibres(zones[a]))[0];

  return (
    <View style={styles.fond}>
      <StatusBar style="light" />
      <ScrollView bounces={false}>
        <View style={[styles.panneau, { paddingTop: marges.top + espaces.l }]}>
          <DecorAccueil />
          <View style={styles.colonne}>
            <View style={styles.marque}>
              <Logo taille={tailles.logo} inverse />
              <Texte variante="sousTitre" couleur="surPanneau" accessibilityRole="header">
                {PARKING.nom}
              </Texte>
            </View>
            <View accessible accessibilityLabel={`${libres} places libres sur ${total}`}>
              <Compteur variante="compteur" couleur="surPanneau" valeur={libres} />
              <Texte variante="action" couleur="surPanneau">
                {libres > 1 ? 'places libres' : 'place libre'} <Texte variante="action" couleur="surPanneauDoux">sur {total}</Texte>
              </Texte>
            </View>
            {maPlace ? (
              <Bouton grand genre="panneau" icone="car" titre={`Garé en ${maPlace.numero}`} onPress={() => navigation.navigate('MaPlace')} />
            ) : (
              <Bouton
                grand
                genre="panneau"
                icone="arrow-right-top"
                titre="Trouver une place"
                desactive={libres === 0}
                onPress={() => ouvrirZone(meilleure)}
              />
            )}
          </View>
        </View>
        <BandeauReseau />
        <View style={[styles.colonne, styles.niveaux]}>
          {NIVEAUX.map((niveau) => (
            <NiveauResume key={niveau} niveau={niveau} zones={zones} maZone={maPlace?.zone} onChoisir={ouvrirZone} />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const creerStyles = (c) => ({
  fond: { flex: 1, backgroundColor: c.fond },
  panneau: {
    backgroundColor: c.panneau,
    paddingHorizontal: espaces.xl,
    paddingBottom: espaces.xl,
    overflow: 'hidden',
    borderBottomLeftRadius: rayons.l,
    borderBottomRightRadius: rayons.l,
  },
  colonne: { width: '100%', maxWidth: tailles.largeurMax, alignSelf: 'center', gap: espaces.l },
  marque: { flexDirection: 'row', alignItems: 'center', gap: espaces.m },
  niveaux: { paddingHorizontal: espaces.xl, paddingVertical: espaces.xl, gap: espaces.xl },
});
