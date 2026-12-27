// État d'une place : toujours un panneau (forme et couleur) et un mot.
import { View } from 'react-native';
import { etatEffectif } from '../services/regles';
import { espaces } from '../theme/theme';
import Panneau from './Panneau';
import Texte from './Texte';

// couleur : texte coloré ; signal : fond d'un grand panneau ; icone : boutons de choix.
export const VISUELS = {
  libre: { forme: 'libre', mot: 'Libre', icone: 'check-circle', couleur: 'libre', signal: 'signalLibre' },
  occupee: { forme: 'occupee', mot: 'Occupée', icone: 'car', couleur: 'occupee', signal: 'signalOccupee' },
  a_verifier: { forme: 'a_verifier', mot: 'À vérifier', icone: 'help-circle', couleur: 'aVerifier', signal: 'signalAVerifier' },
  hors_service: { forme: 'hors_service', mot: 'Hors service', court: 'Fermée', icone: 'cancel', couleur: 'horsService', signal: 'signalHorsService' },
};

// Ma place n'est pas un état : elle prend le bleu des actions.
export const VISUEL_MA_PLACE = { forme: 'ma_place', mot: 'Ma place', couleur: 'accentTexte', signal: 'accent' };

export const visuelDe = (place, maintenant) =>
  VISUELS[place.active ? etatEffectif(place, maintenant) : 'hors_service'];

export default function PastilleEtat({ visuel }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: espaces.s }}>
      <Panneau forme={visuel.forme} />
      <Texte variante="corpsFort" couleur={visuel.couleur}>
        {visuel.mot}
      </Texte>
    </View>
  );
}
