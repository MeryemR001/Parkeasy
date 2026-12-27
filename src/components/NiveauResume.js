// Un niveau en petit : ses quatre zones placées comme sur le vrai plan, séparées par les voies.
import { Pressable, View } from 'react-native';
import { useStyles } from '../context/ThemeContext';
import { LETTRES, idZone } from '../services/parkingConfig';
import { additionnerZones, sommeLibres } from '../services/regles';
import { espaces, opacites, rayons, tailles, traits } from '../theme/theme';
import Compteur from './Compteur';
import Icone from './Icone';
import Texte from './Texte';

const COINS = ['hautGauche', 'hautDroit', 'basGauche', 'basDroit'];

export default function NiveauResume({ niveau, zones, maZone, onChoisir }) {
  const styles = useStyles(creerStyles);
  const ids = LETTRES.map((lettre) => idZone(niveau, lettre)).filter((id) => zones[id]);
  const { libres } = additionnerZones(ids.map((id) => zones[id]));
  return (
    <View style={styles.niveau}>
      <View style={styles.entete}>
        <Texte variante="titre" accessibilityRole="header" style={styles.nom}>
          Niveau {niveau}
        </Texte>
        <Compteur variante="titre" couleur="accentTexte" valeur={libres} />
        <Texte couleur="texteDoux">libres</Texte>
      </View>
      <View style={styles.plan}>
        {ids.map((id, i) => (
          <Tuile key={id} id={id} coin={COINS[i]} zone={zones[id]} estMienne={id === maZone} onPress={() => onChoisir(id)} />
        ))}
      </View>
    </View>
  );
}

function Tuile({ id, coin, zone, estMienne, onPress }) {
  const styles = useStyles(creerStyles);
  const libres = sommeLibres(zone);
  const complet = libres === 0;
  const lettre = id.at(-1);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Zone ${lettre}, niveau ${id[1]} : ${complet ? 'complet' : `${libres} places libres sur ${zone.total}`}`}
      onPress={onPress}
      style={({ pressed }) => [styles.tuile, styles[coin], pressed && { opacity: opacites.appuye }]}
    >
      <View style={styles.ligne}>
        <Texte variante="sousTitre" couleur="texteDoux" style={styles.nom}>
          Zone {lettre}
        </Texte>
        {estMienne && <Icone nom="car" couleur="accentTexte" taille={tailles.iconeS} />}
        {complet ? (
          <>
            <Icone nom="minus-circle" couleur="occupee" taille={tailles.iconeS} />
            <Texte variante="corpsFort" couleur="occupee">Complet</Texte>
          </>
        ) : (
          <Compteur variante="nombre" valeur={libres} />
        )}
      </View>
      <View style={styles.jauge}>
        <View style={[styles.plein, { width: `${(100 * libres) / Math.max(1, zone.total)}%` }]} />
      </View>
    </Pressable>
  );
}

const creerStyles = (c) => ({
  niveau: { gap: espaces.m },
  entete: { flexDirection: 'row', alignItems: 'baseline', gap: espaces.xs },
  nom: { flex: 1 },
  // Une seule dalle, comme l'étage : le blanc au milieu est la croix des voies.
  plan: { flexDirection: 'row', flexWrap: 'wrap', gap: espaces.xs },
  tuile: {
    flexGrow: 1,
    flexBasis: '45%',
    minHeight: tailles.tuileZone,
    justifyContent: 'center',
    gap: espaces.s,
    paddingHorizontal: espaces.l,
    borderRadius: rayons.xs,
    backgroundColor: c.surface,
  },
  hautGauche: { borderTopLeftRadius: rayons.l },
  hautDroit: { borderTopRightRadius: rayons.l },
  basGauche: { borderBottomLeftRadius: rayons.l },
  basDroit: { borderBottomRightRadius: rayons.l },
  ligne: { flexDirection: 'row', alignItems: 'center', gap: espaces.xs },
  jauge: { height: tailles.jauge, borderRadius: rayons.rond, backgroundColor: c.bordure, overflow: 'hidden' },
  plein: { height: tailles.jauge, borderRadius: rayons.rond, backgroundColor: c.accentTexte, minWidth: traits.moyen },
});
