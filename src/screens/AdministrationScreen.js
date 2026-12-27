// Écran 8 : l'administrateur ajoute, modifie, désactive une place et corrige son état.
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Bouton from '../components/Bouton';
import Ecran from '../components/Ecran';
import EtatVide, { Chargement } from '../components/EtatVide';
import FormulairePlace from '../components/FormulairePlace';
import Icone from '../components/Icone';
import PastilleEtat, { VISUELS, visuelDe } from '../components/PastilleEtat';
import Puce from '../components/Puce';
import Texte from '../components/Texte';
import { useAuth } from '../context/AuthContext';
import { useParking } from '../context/ParkingContext';
import { useStyles } from '../context/ThemeContext';
import { PLACES_PAR_ZONE, TYPES, ZONES } from '../services/parkingConfig';
import { ETATS, etatEffectif } from '../services/regles';
import { espaces, opacites, tailles, traits } from '../theme/theme';

export default function AdministrationScreen() {
  const { estAdmin } = useAuth();
  const { places, zones, creerPlacesInitiales } = useParking();
  const [ouverte, setOuverte] = useState(null); // place dépliée
  const [formulaire, setFormulaire] = useState(null); // { place } ou null
  const [creation, setCreation] = useState(false);

  // Sécurité d'affichage. La vraie protection est dans firestore.rules.
  if (!estAdmin) {
    return (
      <Ecran titre="Administration" retour>
        <EtatVide icone="lock" titre="Réservé à l’administrateur" />
      </Ecran>
    );
  }

  // Visible tant qu'une zone est presque vide, même si quelques places sont ajoutées à la main.
  const incomplet = zones && ZONES.some((id) => (zones[id]?.total ?? 0) < PLACES_PAR_ZONE / 2);

  async function creer() {
    setCreation(true);
    await creerPlacesInitiales();
    setCreation(false);
  }

  return (
    <Ecran titre="Administration" retour>
      {incomplet && (
        <Bouton grand titre="Créer les 240 places" icone="auto-fix" enCours={creation} onPress={creer} />
      )}
      <Bouton titre="Ajouter une place" genre={incomplet ? 'secondaire' : 'principal'} icone="plus" onPress={() => setFormulaire({ place: null })} />
      {!places && <Chargement />}
      {places?.length === 0 && (
        <EtatVide icone="parking" titre="Aucune place" texte="Créez les 240 places de départ, ou ajoutez-les une par une." />
      )}
      <View>
        {places?.map((place) => (
          <LignePlace
            key={place.id}
            place={place}
            ouverte={ouverte === place.id}
            onBasculer={() => setOuverte(ouverte === place.id ? null : place.id)}
            onModifier={() => setFormulaire({ place })}
          />
        ))}
      </View>
      {formulaire && <FormulairePlace place={formulaire.place} onFermer={() => setFormulaire(null)} />}
    </Ecran>
  );
}

function LignePlace({ place, ouverte, onBasculer, onModifier }) {
  const { maintenant, activerPlace, corrigerEtat } = useParking();
  const styles = useStyles(creerStyles);
  const etat = etatEffectif(place, maintenant);
  return (
    <View style={styles.ligne}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Gérer la place ${place.numero}, ${visuelDe(place, maintenant).mot}`}
        accessibilityState={{ expanded: ouverte }}
        onPress={onBasculer}
        style={({ pressed }) => [styles.resume, pressed && { opacity: opacites.appuye }]}
      >
        <Texte variante="sousTitre" style={styles.numero}>
          {place.numero}
        </Texte>
        <PastilleEtat visuel={visuelDe(place, maintenant)} />
        <View style={styles.symboles}>
          {place.type !== 'standard' && <Icone nom={TYPES[place.type].icone} taille={tailles.iconeS} couleur="texteDoux" />}
        </View>
        <Icone nom={ouverte ? 'chevron-up' : 'chevron-down'} couleur="texteDoux" />
      </Pressable>

      {ouverte && (
        <View style={styles.actions}>
          <Texte variante="petit" couleur="texteDoux">
            Corriger l’état
          </Texte>
          <View style={styles.rangee}>
            {Object.values(ETATS).map((valeur) => (
              <Puce
                key={valeur}
                titre={VISUELS[valeur].mot}
                icone={VISUELS[valeur].icone}
                choisie={etat === valeur}
                onPress={() => etat !== valeur && corrigerEtat(place.id, valeur)}
              />
            ))}
          </View>
          <View style={styles.rangee}>
            <Bouton titre="Modifier" icone="pencil" genre="secondaire" onPress={onModifier} style={styles.moitie} />
            <Bouton
              titre={place.active ? 'Désactiver' : 'Réactiver'}
              icone={place.active ? 'cancel' : 'check'}
              genre={place.active ? 'danger' : 'secondaire'}
              onPress={() => activerPlace(place.id, !place.active)}
              style={styles.moitie}
            />
          </View>
        </View>
      )}
    </View>
  );
}

const creerStyles = (c) => ({
  ligne: { borderBottomWidth: traits.fin, borderBottomColor: c.bordure },
  resume: { flexDirection: 'row', alignItems: 'center', gap: espaces.m, minHeight: tailles.toucheMin + espaces.s },
  numero: { minWidth: tailles.iconeL },
  symboles: { flex: 1, flexDirection: 'row', gap: espaces.xs },
  actions: { gap: espaces.m, paddingBottom: espaces.l },
  rangee: { flexDirection: 'row', flexWrap: 'wrap', gap: espaces.s },
  moitie: { flexGrow: 1 },
});
