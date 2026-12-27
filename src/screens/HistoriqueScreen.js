// Écran 6 : stationnements terminés, du plus récent au plus ancien.
import { View } from 'react-native';
import Ecran from '../components/Ecran';
import EtatVide, { Chargement } from '../components/EtatVide';
import Texte from '../components/Texte';
import { useParking } from '../context/ParkingContext';
import { useStyles } from '../context/ThemeContext';
import { formaterDate, formaterDuree, formaterHeure } from '../services/format';
import { espaces, rayons, tailles, traits } from '../theme/theme';

const TITRE = 'Historique';

export default function HistoriqueScreen({ navigation }) {
  const { historique, erreur, reessayer } = useParking();
  const styles = useStyles(creerStyles);

  if (!historique) {
    return (
      <Ecran titre={TITRE}>
        {erreur ? (
          <EtatVide icone="cloud-alert" titre="Historique indisponible" texte={erreur} bouton="Réessayer" onPress={reessayer} />
        ) : (
          <Chargement />
        )}
      </Ecran>
    );
  }
  if (historique.length === 0) {
    return (
      <Ecran titre={TITRE}>
        <EtatVide
          icone="history"
          titre="Aucun stationnement pour l’instant"
          texte="Il apparaîtra ici quand vous aurez libéré une place."
          bouton="Voir le plan"
          onPress={() => navigation.navigate('Plan')}
        />
      </Ecran>
    );
  }
  return (
    <Ecran titre={TITRE}>
      <View>
        {historique.map((ligne) => (
          <View key={ligne.id} style={styles.ligne} accessible>
            <View style={styles.numero}>
              <Texte variante="sousTitre" maxFontSizeMultiplier={1}>
                {ligne.numero}
              </Texte>
            </View>
            <View style={styles.dates}>
              <Texte variante="corpsFort">{formaterDate(ligne.debut)}</Texte>
              <Texte variante="petit" couleur="texteDoux">
                {formaterHeure(ligne.debut)} – {formaterHeure(ligne.fin)}
              </Texte>
            </View>
            <Texte variante="sousTitre" couleur="accentTexte">
              {formaterDuree(ligne.fin - ligne.debut)}
            </Texte>
          </View>
        ))}
      </View>
    </Ecran>
  );
}

const creerStyles = (c) => ({
  ligne: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaces.m,
    paddingVertical: espaces.m,
    borderBottomWidth: traits.fin,
    borderBottomColor: c.bordure,
  },
  // Le numéro est dessiné comme une place, ouverte en bas.
  numero: {
    width: tailles.pastilleHistorique,
    height: tailles.pastilleHistorique,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: traits.moyen,
    borderBottomWidth: 0,
    borderColor: c.texteDoux,
    borderTopLeftRadius: rayons.s,
    borderTopRightRadius: rayons.s,
  },
  dates: { flex: 1 },
});
