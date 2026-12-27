// Affiché quand il n'y a rien à montrer, pendant le chargement ou après une erreur.
// Le dessin est une place vide : trois lignes peintes, ouvertes vers le bas.
import { ActivityIndicator, View } from 'react-native';
import { useStyles, useTheme } from '../context/ThemeContext';
import { espaces, tailles, traits } from '../theme/theme';
import Bouton from './Bouton';
import Icone from './Icone';
import Texte from './Texte';

export default function EtatVide({ icone, titre, texte, bouton, onPress }) {
  const styles = useStyles(creerStyles);
  return (
    <View style={styles.cadre}>
      <View style={styles.place}>
        <Icone nom={icone} taille={tailles.iconeL} couleur="accentTexte" />
      </View>
      <Texte variante="titre" centre>
        {titre}
      </Texte>
      {texte && (
        <Texte couleur="texteDoux" centre>
          {texte}
        </Texte>
      )}
      {bouton && <Bouton titre={bouton} onPress={onPress} />}
    </View>
  );
}

export function Chargement({ texte = 'Chargement…' }) {
  const { couleurs } = useTheme();
  const styles = useStyles(creerStyles);
  return (
    <View style={styles.cadre} accessibilityRole="progressbar" accessibilityLabel={texte}>
      <View style={styles.place}>
        <ActivityIndicator size="large" color={couleurs.accentTexte} />
      </View>
      <Texte variante="sousTitre">{texte}</Texte>
    </View>
  );
}

const creerStyles = (c) => ({
  cadre: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: espaces.m, padding: espaces.xl },
  place: {
    width: tailles.placeLargeur,
    height: tailles.placeHauteur,
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: c.marquage,
    borderWidth: traits.peinture,
    borderBottomWidth: 0,
    marginBottom: espaces.s,
  },
});
