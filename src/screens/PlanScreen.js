// Plan : choix du niveau et de la zone, puis les places vues du dessus.
import { useCallback } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ecran, { BandeauReseau } from '../components/Ecran';
import EtatVide, { Chargement } from '../components/EtatVide';
import PlanNiveau from '../components/PlanNiveau';
import Segments from '../components/Segments';
import { useParking } from '../context/ParkingContext';
import { useStyles } from '../context/ThemeContext';
import { LETTRES, NIVEAUX, idZone } from '../services/parkingConfig';
import { sommeLibres } from '../services/regles';
import { espaces, tailles } from '../theme/theme';

export default function PlanScreen({ navigation }) {
  const { zones, places, zoneAffichee, choisirZone, chargement, erreur, reessayer, maintenant, favoris, maPlace, horsLigne } = useParking();
  const styles = useStyles(creerStyles);
  const marges = useSafeAreaInsets();
  const niveau = Number(zoneAffichee[1]);
  const lettre = zoneAffichee.at(-1);
  const ouvrir = useCallback((place) => navigation.navigate('DetailPlace', { placeId: place.id }), [navigation]);
  const choisirLettre = useCallback((l) => choisirZone(idZone(niveau, l)), [choisirZone, niveau]);

  if (erreur || chargement) {
    return (
      <Ecran titre="Plan">
        {erreur ? (
          <EtatVide icone="cloud-alert" titre="Plan indisponible" texte={erreur} bouton="Réessayer" onPress={reessayer} />
        ) : (
          <Chargement texte={horsLigne ? 'En attente du réseau…' : 'Chargement du plan…'} />
        )}
      </Ecran>
    );
  }

  const libresDe = (id) => (zones[id] ? sommeLibres(zones[id]) : 0);
  return (
    <View style={styles.fond}>
      <View style={[styles.choix, { paddingTop: marges.top + espaces.s }]}>
        <Segments
          discret
          valeur={niveau}
          onChoisir={(n) => choisirZone(idZone(n, lettre))}
          choix={NIVEAUX.map((n) => ({ id: n, titre: `Niveau ${n}`, label: `Niveau ${n}` }))}
        />
        <Segments
          valeur={lettre}
          onChoisir={choisirLettre}
          choix={LETTRES.map((l) => {
            const libres = libresDe(idZone(niveau, l));
            return { id: l, titre: l, detail: libres ? `${libres} libres` : 'Complet', label: `Zone ${l}, ${libres} places libres` };
          })}
        />
      </View>
      <BandeauReseau />
      <PlanNiveau
        niveau={niveau}
        lettre={lettre}
        places={places}
        zones={zones}
        maintenant={maintenant}
        maPlaceId={maPlace?.id}
        favoris={favoris}
        onChoisirPlace={ouvrir}
        onChoisirZone={choisirLettre}
      />
    </View>
  );
}

const creerStyles = (c) => ({
  fond: { flex: 1, backgroundColor: c.fond },
  choix: {
    width: '100%',
    maxWidth: tailles.largeurMax,
    alignSelf: 'center',
    gap: espaces.s,
    paddingHorizontal: espaces.l,
    paddingBottom: espaces.m,
  },
});
