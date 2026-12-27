// Écran 4 : détail d'une place. Se garer, confirmer l'état, favori, itinéraire.
import { useState } from 'react';
import { Linking, View } from 'react-native';
import Bouton from '../components/Bouton';
import BoutonDirection from '../components/BoutonDirection';
import BoutonIcone from '../components/BoutonIcone';
import Ecran from '../components/Ecran';
import EtatVide, { Chargement } from '../components/EtatVide';
import Icone from '../components/Icone';
import Panneau from '../components/Panneau';
import { VISUELS, VISUEL_MA_PLACE, visuelDe } from '../components/PastilleEtat';
import Texte from '../components/Texte';
import Voiture from '../components/Voiture';
import { useParking, usePlace } from '../context/ParkingContext';
import { useStyles, useTheme } from '../context/ThemeContext';
import { lienItineraire } from '../services/adresse';
import { formaterDuree, formaterHeure } from '../services/format';
import { PARKING, TYPES, lireNumero } from '../services/parkingConfig';
import { ETATS } from '../services/regles';
import { espaces, tailles, traits } from '../theme/theme';

export default function DetailPlaceScreen({ route, navigation }) {
  const { placeId } = route.params;
  const { maPlace, maintenant, favoris, basculerFavori, seGarer, confirmerEtat, annoncer } = useParking();
  const styles = useStyles(creerStyles);
  const { couleurs } = useTheme();
  const [enCours, setEnCours] = useState(null); // nom de l'action en cours

  const place = usePlace(placeId);
  if (!place) {
    return (
      <Ecran titre={`Place ${placeId}`} retour>
        {place === undefined ? <Chargement /> : <EtatVide icone="map-marker-off" titre="Cette place n’existe plus" />}
      </Ecran>
    );
  }

  const visuel = visuelDe(place, maintenant);
  const estMienne = maPlace?.id === place.id;
  const affiche = estMienne ? VISUEL_MA_PLACE : visuel;
  const encre = estMienne ? 'surAccent' : 'surSignal'; // couleur posée sur le panneau
  const estFavorite = favoris.includes(place.id);
  const presente = visuel === VISUELS.occupee || visuel === VISUELS.a_verifier;

  async function lancer(nom, action) {
    setEnCours(nom);
    await action();
    setEnCours(null);
  }

  async function ouvrirItineraire() {
    try {
      await Linking.openURL(lienItineraire());
    } catch {
      annoncer('Impossible d’ouvrir Google Maps sur cet appareil.', 'erreur');
    }
  }

  return (
    <Ecran
      titre={`Place ${place.numero}`}
      retour
      action={
        <BoutonIcone
          icone={estFavorite ? 'star' : 'star-outline'}
          label={estFavorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
          couleur={estFavorite ? 'accentTexte' : 'texte'}
          selectionne={estFavorite}
          onPress={() => basculerFavori(place.id)}
        />
      }
    >
      {/* Grand panneau d'état : lisible d'un coup d'œil */}
      <View style={[styles.bande, { backgroundColor: couleurs[affiche.signal] }]}>
        <View style={styles.etat} accessible>
          <Panneau forme={affiche.forme} taille={tailles.iconeL} />
          <Texte variante="etat" couleur={encre} maxFontSizeMultiplier={1}>
            {affiche.mot}
          </Texte>
          <Texte variante="corpsFort" couleur={encre}>
            {estMienne ? 'Confirmée' : 'Signalée'} à {formaterHeure(place.confirmeLe)}
          </Texte>
          <Texte variante="petit" couleur={encre}>
            il y a {formaterDuree(maintenant - place.confirmeLe)}
          </Texte>
        </View>
        <View style={[styles.place, { borderColor: couleurs[encre] }]} aria-hidden>
          {!presente && (
            <Texte variante="etat" couleur={encre} maxFontSizeMultiplier={1}>
              {lireNumero(place.numero).n}
            </Texte>
          )}
          <Voiture
            place={place}
            presente={presente}
            estMienne={estMienne}
            hauteur={tailles.detailVoiture}
            couleurFixe={couleurs.voitures[0]}
          />
        </View>
      </View>

      <BoutonDirection titre="Y aller" detail="itinéraire dans Google Maps" onPress={ouvrirItineraire} />
      <Texte variante="petit" couleur="texteDoux">
        {PARKING.nom}, {PARKING.adresse}
      </Texte>

      {(place.type !== 'standard' || Boolean(place.indication)) && (
        <View style={styles.infos}>
          {place.type !== 'standard' && <Info icone={TYPES[place.type].icone} texte={`Place ${TYPES[place.type].mot}`} />}
          {Boolean(place.indication) && <Info icone="information-outline" texte={place.indication} />}
        </View>
      )}

      {estMienne && (
        <>
          <Texte>Vous êtes garé ici. Un rappel arrivera au bout de 4 h.</Texte>
          <Bouton
            titre="Voir le chronomètre"
            icone="timer-outline"
            genre="secondaire"
            onPress={() => navigation.popTo('Onglets', { screen: 'MaPlace' })}
          />
        </>
      )}

      {!estMienne && visuel === VISUELS.libre && (
        <>
          <Bouton
            titre="Me garer ici"
            icone="car-arrow-right"
            genre="secondaire"
            enCours={enCours === 'garer'}
            desactive={Boolean(maPlace)}
            onPress={() => lancer('garer', () => seGarer(place.id))}
          />
          {maPlace && (
            <Texte couleur="texteDoux">
              Vous occupez déjà la place {maPlace.numero}. Libérez-la d’abord.
            </Texte>
          )}
          {place.type === 'pmr' && !maPlace && (
            <Texte couleur="texteDoux">
              Place réservée aux personnes titulaires d’une carte de stationnement PMR.
            </Texte>
          )}
        </>
      )}

      {!estMienne && visuel === VISUELS.occupee && (
        <Texte couleur="texteDoux">
          Quelqu’un est garé ici. L’état change dès que la place se libère.
        </Texte>
      )}
      {visuel === VISUELS.hors_service && !estMienne && (
        <Texte couleur="texteDoux">
          Cette place est désactivée pour le moment.
        </Texte>
      )}

      {!estMienne && visuel === VISUELS.a_verifier && (
        <>
          <Texte>Vous êtes devant la place ? Dites-nous si elle est libre.</Texte>
          <Bouton
            titre="Elle est libre"
            icone="check-circle"
            genre="secondaire"
            enCours={enCours === ETATS.LIBRE}
            desactive={enCours !== null}
            onPress={() => lancer(ETATS.LIBRE, () => confirmerEtat(place.id, ETATS.LIBRE))}
          />
          <Bouton
            titre="Une voiture est garée"
            icone="car"
            genre="secondaire"
            enCours={enCours === ETATS.OCCUPEE}
            desactive={enCours !== null}
            onPress={() => lancer(ETATS.OCCUPEE, () => confirmerEtat(place.id, ETATS.OCCUPEE))}
          />
        </>
      )}
    </Ecran>
  );
}

function Info({ icone, texte }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: espaces.xs }}>
      <Icone nom={icone} taille={tailles.iconeM} />
      <Texte variante="corpsFort">
        {texte}
      </Texte>
    </View>
  );
}

const creerStyles = () => ({
  bande: {
    minHeight: tailles.detailBande,
    marginHorizontal: -espaces.l, // le panneau touche les bords de l'écran
    paddingLeft: espaces.l,
    paddingRight: espaces.xl,
    flexDirection: 'row',
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  etat: { flex: 1, justifyContent: 'center', alignItems: 'flex-start', gap: espaces.xs, paddingVertical: espaces.l },
  // Le motif signature : trois lignes peintes, ouvertes vers le bas.
  place: {
    width: tailles.detailPlaceLargeur,
    marginTop: espaces.xl,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: traits.peinture,
    borderBottomWidth: 0,
  },
  infos: { flexDirection: 'row', flexWrap: 'wrap', gap: espaces.l },
});
