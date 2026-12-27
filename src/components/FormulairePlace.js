// Fenêtre de l'administrateur pour ajouter ou modifier une place.
import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, View } from 'react-native';
import { useParking } from '../context/ParkingContext';
import { useStyles } from '../context/ThemeContext';
import { messageErreur } from '../services/erreurs';
import { TYPES } from '../services/parkingConfig';
import { validerPlace } from '../services/regles';
import { espaces, rayons, tailles } from '../theme/theme';
import Bouton from './Bouton';
import Champ from './Champ';
import MessageErreur from './MessageErreur';
import Puce from './Puce';
import Texte from './Texte';

// place = null pour un ajout.
export default function FormulairePlace({ place, onFermer }) {
  const { ajouterPlace, modifierPlace } = useParking();
  const styles = useStyles(creerStyles);
  const [donnees, setDonnees] = useState(place ?? { numero: '', type: 'standard', indication: '' });
  const [erreur, setErreur] = useState(null);
  const [enCours, setEnCours] = useState(false);
  const changer = (changements) => setDonnees({ ...donnees, ...changements });

  async function enregistrer() {
    setErreur(null);
    try {
      validerPlace(donnees);
    } catch (e) {
      setErreur(messageErreur(e));
      return;
    }
    setEnCours(true);
    const reussi = place ? await modifierPlace(place.id, donnees) : await ajouterPlace(donnees);
    setEnCours(false);
    if (reussi) onFermer();
    else setErreur('L’enregistrement a échoué. Lisez le message affiché en haut de l’écran.');
  }

  return (
    <Modal transparent animationType="fade" onRequestClose={onFermer}>
      <KeyboardAvoidingView style={styles.voile} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView style={styles.boite} contentContainerStyle={styles.contenu} keyboardShouldPersistTaps="handled">
          <Texte variante="titre">{place ? `Modifier ${place.numero}` : 'Nouvelle place'}</Texte>
          {!place && (
            <Champ
              titre="Numéro (niveau, zone, 01 à 35)"
              placeholder="N1-A-31"
              value={donnees.numero}
              onChangeText={(numero) => changer({ numero })}
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={7}
            />
          )}
          <View style={styles.options}>
            {Object.entries(TYPES).map(([type, { mot, icone }]) => (
              <Puce key={type} titre={mot} icone={icone} choisie={donnees.type === type} onPress={() => changer({ type })} />
            ))}
          </View>
          <Champ
            titre="Indication (facultatif)"
            placeholder="Près de l’ascenseur"
            value={donnees.indication}
            onChangeText={(indication) => changer({ indication })}
            maxLength={60}
          />
          <MessageErreur texte={erreur} />
          <Bouton titre="Enregistrer" icone="check" enCours={enCours} onPress={enregistrer} />
          <Bouton titre="Annuler" genre="secondaire" onPress={onFermer} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const creerStyles = (c) => ({
  voile: { flex: 1, justifyContent: 'center', padding: espaces.l, backgroundColor: c.voile },
  boite: {
    flexGrow: 0,
    width: '100%',
    maxWidth: tailles.largeurMax,
    alignSelf: 'center',
    borderRadius: rayons.l,
    backgroundColor: c.fond,
  },
  contenu: { padding: espaces.xl, gap: espaces.l },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: espaces.s },
});
