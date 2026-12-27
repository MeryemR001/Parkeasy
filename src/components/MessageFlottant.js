// Petit message sous le titre (il ne cache aucun bouton principal) : succès, information ou erreur.
import { useEffect } from 'react';
import { Pressable } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useParking } from '../context/ParkingContext';
import { useStyles } from '../context/ThemeContext';
import { durees, espaces, rayons, tailles, traits } from '../theme/theme';
import Icone from './Icone';
import Texte from './Texte';

const GENRES = {
  succes: { icone: 'check-circle', couleur: 'accentTexte' },
  info: { icone: 'information', couleur: 'accentTexte' },
  erreur: { icone: 'alert-circle', couleur: 'erreur' },
};

export default function MessageFlottant() {
  const { message, effacerMessage } = useParking();
  const styles = useStyles(creerStyles);
  const marges = useSafeAreaInsets();

  useEffect(() => {
    if (!message) return undefined;
    const minuterie = setTimeout(effacerMessage, durees.message);
    return () => clearTimeout(minuterie);
  }, [message, effacerMessage]);

  if (!message) return null;
  const genre = GENRES[message.type];
  return (
    <Animated.View
      key={message.id}
      entering={FadeInUp.duration(durees.moyen)}
      exiting={FadeOutUp.duration(durees.court)}
      style={[styles.position, { top: marges.top + tailles.toucheMin + espaces.l }]}
    >
      <Pressable accessibilityRole="alert" accessibilityLiveRegion="polite" onPress={effacerMessage} style={styles.boite}>
        <Icone nom={genre.icone} couleur={genre.couleur} />
        <Texte style={styles.texte}>{message.texte}</Texte>
      </Pressable>
    </Animated.View>
  );
}

const creerStyles = (c) => ({
  position: {
    position: 'absolute',
    left: espaces.l,
    right: espaces.l,
    maxWidth: tailles.largeurMax,
    marginHorizontal: 'auto',
  },
  boite: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaces.m,
    padding: espaces.l,
    borderRadius: rayons.m,
    borderWidth: traits.moyen,
    borderColor: c.bordure,
    backgroundColor: c.fond,
  },
  texte: { flex: 1 },
});
