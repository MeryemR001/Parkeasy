// Champ de formulaire avec son titre. Le mot de passe peut être affiché.
import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { useStyles, useTheme } from '../context/ThemeContext';
import { espaces, rayons, tailles, textes, traits } from '../theme/theme';
import BoutonIcone from './BoutonIcone';
import Texte from './Texte';

export default function Champ({ titre, motDePasse, ...reste }) {
  const { couleurs } = useTheme();
  const styles = useStyles(creerStyles);
  const [cache, setCache] = useState(true);
  const [actif, setActif] = useState(false);
  return (
    <View style={styles.bloc}>
      <Texte variante="petit" couleur="texteDoux">
        {titre}
      </Texte>
      <View style={[styles.cadre, actif && styles.cadreActif]}>
        <TextInput
          accessibilityLabel={titre}
          placeholderTextColor={couleurs.texteDoux}
          secureTextEntry={Boolean(motDePasse && cache)}
          onFocus={() => setActif(true)}
          onBlur={() => setActif(false)}
          maxFontSizeMultiplier={tailles.textePlafond}
          style={styles.saisie}
          {...reste}
        />
        {motDePasse && (
          <BoutonIcone
            icone={cache ? 'eye-outline' : 'eye-off-outline'}
            label={cache ? 'Afficher le mot de passe' : 'Masquer le mot de passe'}
            couleur="texteDoux"
            onPress={() => setCache(!cache)}
          />
        )}
      </View>
    </View>
  );
}

const creerStyles = (c) => ({
  bloc: { gap: espaces.xs },
  cadre: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: tailles.toucheMin + espaces.s,
    borderRadius: rayons.m,
    borderWidth: traits.moyen,
    borderColor: c.surface,
    backgroundColor: c.surface,
  },
  cadreActif: { borderColor: c.accentTexte, backgroundColor: c.fond },
  saisie: {
    ...textes.corps,
    lineHeight: undefined, // évite un texte décalé sur Android
    flex: 1,
    minWidth: 0,
    color: c.texte,
    paddingHorizontal: espaces.l,
    paddingVertical: espaces.m,
    outlineStyle: 'none',
  },
});
