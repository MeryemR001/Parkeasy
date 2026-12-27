// À droite du compteur : trois places vues du dessus, celle du milieu est libre.
import { View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStyles, useTheme } from '../context/ThemeContext';
import { espaces, rayons, tailles, traits } from '../theme/theme';
import { DessinVoiture } from './Voiture';

const PLACES = [4, null, 0]; // couleur de la voiture, ou place libre

export default function DecorAccueil() {
  const { width } = useWindowDimensions();
  const { couleurs } = useTheme();
  const styles = useStyles(creerStyles);
  const marges = useSafeAreaInsets();
  if (width < tailles.decorAccueilLarge) return null;
  return (
    <View style={[styles.decor, { top: marges.top + espaces.s }]} aria-hidden>
      {PLACES.map((teinte, i) => (
        <View key={i} style={styles.place}>
          {teinte !== null && (
            <View style={styles.voiture}>
              <DessinVoiture hauteur={tailles.decorAccueil} couleur={couleurs.voitures[teinte]} />
            </View>
          )}
        </View>
      ))}
    </View>
  );
}

const creerStyles = (c) => ({
  decor: { position: 'absolute', right: -espaces.s, pointerEvents: 'none', borderBottomWidth: traits.epais, borderColor: c.panneauTrait },
  place: {
    width: tailles.decorAccueil,
    height: tailles.decorAccueilHaut,
    alignItems: 'center',
    justifyContent: 'center',
    borderTopWidth: traits.epais,
    borderColor: c.panneauTrait,
    borderTopLeftRadius: rayons.xs,
  },
  voiture: { transform: [{ rotate: '-90deg' }] },
});
