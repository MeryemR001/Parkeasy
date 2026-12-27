// Une place sur le plan : numéro, type, état (symbole et mot) et voiture.
import { memo } from 'react';
import { Pressable, View } from 'react-native';
import { useStyles } from '../context/ThemeContext';
import { TYPES, lireNumero } from '../services/parkingConfig';
import { ETATS, etatEffectif } from '../services/regles';
import { opacites, rayons, tailles, traits } from '../theme/theme';
import Icone from './Icone';
import Panneau from './Panneau';
import { VISUELS, VISUEL_MA_PLACE, visuelDe } from './PastilleEtat';
import Texte from './Texte';
import Voiture from './Voiture';

// Position et taille en points. sens = 1 : ouverte vers le bas.
function Emplacement({ place, maintenant, left, top, largeur, hauteur, sens, estMienne, estFavorite, onPress }) {
  const styles = useStyles(creerStyles);
  const visuel = visuelDe(place, maintenant);
  const affiche = estMienne ? VISUEL_MA_PLACE : visuel;
  const presente = place.active && etatEffectif(place, maintenant) !== ETATS.LIBRE;
  const type = TYPES[place.type];
  const zone = hauteur - tailles.numeroPlace - tailles.motPlace - 2 * traits.epais;
  const hauteurVoiture = Math.min(zone, (largeur * 0.74 * tailles.voitureLongueur) / tailles.voitureLargeur);

  const description = [
    `Place ${place.numero}`,
    estMienne ? 'votre place' : visuel.mot,
    place.type !== 'standard' && type.mot,
    estFavorite && 'favorite',
  ].filter(Boolean);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={description.join(', ')}
      onPress={() => onPress(place)}
      style={({ pressed }) => [
        styles.place,
        { left, top, width: largeur, height: hauteur },
        sens === 1 ? styles.ouverteEnBas : styles.ouverteEnHaut,
        presente && styles.occupee,
        !place.active && styles.horsService,
        estMienne && styles.mienne,
        pressed && { opacity: opacites.appuye },
      ]}
    >
      <View style={styles.numero}>
        <Texte variante="numero" couleur={estMienne ? 'accentTexte' : 'texte'} maxFontSizeMultiplier={1}>
          {lireNumero(place.numero).n}
        </Texte>
        {estFavorite && <Icone nom="star" taille={tailles.iconeXs} couleur="accentTexte" />}
        {place.type !== 'standard' && presente && largeur >= tailles.placeSerree && <Icone nom={type.icone} taille={tailles.iconeXs} couleur="accentTexte" />}
        {/* Le symbole d'état d'une place occupée reste petit : le bleu doit dominer le plan. */}
        {presente && <Panneau forme={affiche.forme} taille={tailles.iconeXs} />}
      </View>
      <View style={styles.milieu}>
        {!presente && place.type !== 'standard' && <Icone nom={type.icone} couleur="accentTexte" />}
        {!presente && <Panneau forme={affiche.forme} taille={tailles.repere} />}
        <View style={styles.voiture}>
          <Voiture place={place} presente={presente} estMienne={estMienne} hauteur={hauteurVoiture} sens={sens} />
        </View>
      </View>
      <View style={styles.mot}>
        <Texte variante="sol" couleur={visuel === VISUELS.occupee && !estMienne ? 'texteDoux' : affiche.couleur} maxFontSizeMultiplier={1} numberOfLines={1}>
          {affiche.court ?? affiche.mot}
        </Texte>
      </View>
    </Pressable>
  );
}

export default memo(Emplacement);

const creerStyles = (c) => ({
  place: {
    position: 'absolute',
    alignItems: 'center',
    backgroundColor: c.placeLibre,
    borderColor: c.marquage,
    borderLeftWidth: traits.fin,
    borderRightWidth: traits.fin,
  },
  // Comme un vrai marquage au sol : un côté reste ouvert vers l'allée.
  ouverteEnBas: { flexDirection: 'column', borderTopWidth: traits.moyen },
  ouverteEnHaut: { flexDirection: 'column-reverse', borderBottomWidth: traits.moyen },
  occupee: { backgroundColor: c.placeOccupee },
  horsService: { backgroundColor: c.sol },
  mienne: { borderColor: c.accentTexte, borderWidth: traits.epais, borderRadius: rayons.xs, zIndex: 1 },
  numero: { height: tailles.numeroPlace, flexDirection: 'row', alignItems: 'center', gap: traits.moyen },
  milieu: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: traits.epais },
  voiture: { position: 'absolute' },
  mot: { height: tailles.motPlace, justifyContent: 'center' },
});
