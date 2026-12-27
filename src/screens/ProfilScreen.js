// Écran 7 : profil, thème, favoris, déconnexion.
import { useState } from 'react';
import { Pressable, Switch, View } from 'react-native';
import Bouton from '../components/Bouton';
import BoutonIcone from '../components/BoutonIcone';
import Ecran from '../components/Ecran';
import PastilleEtat, { visuelDe } from '../components/PastilleEtat';
import Texte from '../components/Texte';
import { useAuth } from '../context/AuthContext';
import { useParking, usePlace } from '../context/ParkingContext';
import { useStyles, useTheme } from '../context/ThemeContext';
import { messageErreur } from '../services/erreurs';
import { espaces, tailles, traits } from '../theme/theme';

export default function ProfilScreen({ navigation }) {
  const { utilisateur, estAdmin, deconnecter } = useAuth();
  const { favoris, annoncer } = useParking();
  const { estSombre, basculerTheme, couleurs } = useTheme();
  const styles = useStyles(creerStyles);
  const [sortie, setSortie] = useState(false);

  async function quitter() {
    setSortie(true);
    try {
      await deconnecter();
    } catch (e) {
      annoncer(messageErreur(e), 'erreur');
      setSortie(false);
    }
  }

  return (
    <Ecran titre="Profil">
      <View>
        <Texte variante="sousTitre">{utilisateur?.nom}</Texte>
        <Texte couleur="texteDoux">{utilisateur?.email}</Texte>
        <Texte variante="petit" couleur="texteDoux">
          {estAdmin ? 'Administrateur' : 'Conducteur'} · Les autres ne voient jamais votre nom.
        </Texte>
      </View>

      {estAdmin && <Bouton titre="Administrer le parking" icone="shield-account" onPress={() => navigation.navigate('Administration')} />}

      <View style={[styles.section, styles.rangee]}>
        <Texte variante="sousTitre" style={styles.plein}>
          Thème sombre
        </Texte>
        <Switch
          accessibilityLabel="Thème sombre"
          value={estSombre}
          onValueChange={basculerTheme}
          trackColor={{ true: couleurs.accentTexte, false: couleurs.bordure }}
          thumbColor={couleurs.surAccent}
          activeThumbColor={couleurs.surAccent}
        />
      </View>

      <View style={styles.section}>
        <Texte variante="sousTitre">Places favorites</Texte>
        {favoris.length === 0 && (
          <Texte couleur="texteDoux">Ouvrez une place sur le plan et touchez l’étoile pour la retrouver ici.</Texte>
        )}
        {favoris.map((id) => (
          <Favori key={id} placeId={id} onOuvrir={() => navigation.navigate('DetailPlace', { placeId: id })} />
        ))}
      </View>

      <View style={styles.section}>
        <Bouton titre="Se déconnecter" icone="logout" genre="danger" enCours={sortie} onPress={quitter} />
      </View>
    </Ecran>
  );
}

function Favori({ placeId, onOuvrir }) {
  const styles = useStyles(creerStyles);
  const { basculerFavori, maintenant } = useParking();
  const place = usePlace(placeId);
  if (!place) return null; // pas encore reçue, ou elle n'existe plus
  return (
    <View style={styles.rangee}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Ouvrir la place ${placeId}`} onPress={onOuvrir} style={[styles.rangee, styles.plein]}>
        <Texte variante="sousTitre">{placeId}</Texte>
        <PastilleEtat visuel={visuelDe(place, maintenant)} />
      </Pressable>
      <BoutonIcone icone="star-off-outline" label={`Retirer ${placeId} des favoris`} couleur="texteDoux" onPress={() => basculerFavori(placeId)} />
    </View>
  );
}

const creerStyles = (c) => ({
  section: { gap: espaces.m, paddingTop: espaces.l, borderTopWidth: traits.fin, borderTopColor: c.bordure },
  rangee: { flexDirection: 'row', alignItems: 'center', gap: espaces.m, minHeight: tailles.toucheMin },
  plein: { flex: 1 },
});
