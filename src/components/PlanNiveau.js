// Plan d'un niveau vu du dessus. Une « caméra » se déplace et zoome : la zone choisie
// montre ses vraies places, les trois autres montrent leur nombre de places libres.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useStyles } from '../context/ThemeContext';
import { ALLEE, ENTREES, NIVEAU, PLACE, VOIE, VOIE_X, VOIE_Y, VUE_ZONE, alleesZone, bandeZone, cadreZone, rectPlace } from '../services/geometrie';
import { LETTRES, TYPES, idZone } from '../services/parkingConfig';
import { sommeLibres } from '../services/regles';
import { durees, espaces, rayons, tailles, traits } from '../theme/theme';
import BoutonIcone from './BoutonIcone';
import Emplacement from './Emplacement';
import Icone from './Icone';
import Texte from './Texte';

const BARRE = tailles.toucheMin + espaces.s; // légende et zoom, sous le plan : rien n'est caché
const DOUX = { duration: durees.camera, easing: Easing.inOut(Easing.cubic) };

export default function PlanNiveau(props) {
  const [cadre, setCadre] = useState(null); // place disponible pour le plan, sans la barre du bas
  const styles = useStyles(creerStyles);
  return (
    <View
      testID="cadre-plan"
      style={styles.cadre}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (width && height) setCadre({ l: width, h: height - BARRE });
      }}
    >
      {cadre && <Camera key={`${cadre.l}x${cadre.h}`} cadre={cadre} {...props} />}
    </View>
  );
}

function Camera({ cadre, niveau, lettre, places, zones, maintenant, maPlaceId, favoris, onChoisirPlace, onChoisirZone }) {
  const styles = useStyles(creerStyles);
  const u = Math.min(cadre.l / VUE_ZONE, tailles.uniteMax); // points par unité du plan
  const largeur = NIVEAU.l * u;
  const hauteur = NIVEAU.h * u;
  const zoomMin = Math.min(cadre.l / largeur, cadre.h / hauteur);

  const zoom = useSharedValue(zoomMin);
  const x = useSharedValue((cadre.l - largeur * zoomMin) / 2);
  const y = useSharedValue((cadre.h - hauteur * zoomMin) / 2);
  const depart = useSharedValue({ x: 0, y: 0, zoom: 1, fx: 0, fy: 0 });
  const dernierGeste = useSharedValue(0); // heure du dernier mouvement du plan

  // Garde le plan dans le cadre, centré s'il est plus petit.
  const borner = useCallback(
    (valeur, taille, place) => {
      'worklet';
      return taille <= place ? (place - taille) / 2 : Math.min(0, Math.max(place - taille, valeur));
    },
    [],
  );
  const viser = useCallback(
    (z, vx, vy, duree = DOUX) => {
      'worklet';
      zoom.value = withTiming(z, duree);
      x.value = withTiming(borner(vx, largeur * z, cadre.l), duree);
      y.value = withTiming(borner(vy, hauteur * z, cadre.h), duree);
    },
    [borner, cadre, largeur, hauteur, zoom, x, y],
  );
  // Zoome en gardant le même point sous le doigt (ou au centre).
  const zoomer = useCallback(
    (z, px = cadre.l / 2, py = cadre.h / 2) => {
      'worklet';
      const suivant = Math.min(tailles.zoomMax, Math.max(zoomMin, z));
      const rapport = suivant / zoom.value;
      viser(suivant, px - (px - x.value) * rapport, py - (py - y.value) * rapport, { duration: durees.moyen });
    },
    [cadre, viser, zoomMin, zoom, x, y],
  );
  const montrerZone = useCallback(() => {
    const zone = cadreZone(lettre);
    viser(1, zone.est ? cadre.l - largeur : 0, -(zone.y - espaces.xs) * u);
  }, [lettre, cadre, largeur, u, viser]);

  // La caméra part de la vue d'ensemble et plonge vers la zone choisie.
  useEffect(montrerZone, [montrerZone, niveau]);

  const gestes = useMemo(() => {
    const glisser = Gesture.Pan()
      .minDistance(8)
      .averageTouches(true)
      .onStart(() => {
        depart.value = { ...depart.value, x: x.value, y: y.value };
      })
      .onChange((e) => {
        dernierGeste.value = Date.now();
        x.value = borner(x.value + e.changeX, largeur * zoom.value, cadre.l);
        y.value = borner(y.value + e.changeY, hauteur * zoom.value, cadre.h);
      })
      .onEnd(() => {
        dernierGeste.value = Date.now();
      });
    const pincer = Gesture.Pinch()
      .onStart((e) => {
        depart.value = { x: x.value, y: y.value, zoom: zoom.value, fx: e.focalX, fy: e.focalY };
      })
      .onUpdate((e) => {
        const d = depart.value;
        const z = Math.min(tailles.zoomMax, Math.max(zoomMin, d.zoom * e.scale));
        const rapport = z / d.zoom;
        zoom.value = z;
        x.value = borner(d.fx - (d.fx - d.x) * rapport, largeur * z, cadre.l);
        y.value = borner(d.fy - (d.fy - d.y) * rapport, hauteur * z, cadre.h);
      });
    return Gesture.Simultaneous(glisser, pincer);
  }, [borner, cadre, largeur, hauteur, zoomMin, depart, dernierGeste, zoom, x, y]);

  const styleCamera = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }, { scale: zoom.value }],
  }));

  // Relâcher le doigt après un glissement ne doit pas compter comme un toucher.
  const vientDeGlisser = useCallback(() => Date.now() - dernierGeste.value < durees.court, [dernierGeste]);

  // De loin, les places sont trop petites pour le doigt : le premier toucher rapproche.
  const toucherPlace = useCallback(
    (place) => {
      if (vientDeGlisser()) return;
      if (zoom.value < tailles.zoomLisible) montrerZone();
      else onChoisirPlace(place);
    },
    [vientDeGlisser, zoom, montrerZone, onChoisirPlace],
  );

  return (
    <>
      <GestureDetector gesture={gestes}>
        <View style={styles.vue}>
          <Animated.View style={[styles.niveau, { width: largeur, height: hauteur }, styleCamera]}>
            <Sol u={u} />
            {LETTRES.map((l) =>
              l === lettre && places ? (
                places.map((place) => {
                  const r = rectPlace(place.numero);
                  return (
                    <Emplacement
                      key={place.id}
                      place={place}
                      maintenant={maintenant}
                      left={r.x * u}
                      top={r.y * u}
                      largeur={r.l * u}
                      hauteur={r.h * u}
                      sens={r.sens}
                      estMienne={place.id === maPlaceId}
                      estFavorite={favoris.includes(place.id)}
                      onPress={toucherPlace}
                    />
                  );
                })
              ) : (
                <ZoneLointaine
                  key={l}
                  lettre={l}
                  u={u}
                  compte={zones[idZone(niveau, l)]}
                  onPress={() => !vientDeGlisser() && onChoisirZone(l)}
                />
              ),
            )}
          </Animated.View>
        </View>
      </GestureDetector>
      <View style={styles.barre}>
        <View style={styles.legende}>{cadre.l >= tailles.legendeMin && <Legende />}</View>
        <BoutonIcone icone="plus" label="Agrandir le plan" couleur="accentTexte" onPress={() => zoomer(zoom.value * tailles.zoomPas)} />
        <BoutonIcone icone="minus" label="Réduire le plan" couleur="accentTexte" onPress={() => zoomer(zoom.value / tailles.zoomPas)} />
        <BoutonIcone icone="fit-to-page-outline" label="Voir tout le niveau" couleur="accentTexte" onPress={() => viser(zoomMin, 0, 0)} />
      </View>
    </>
  );
}

function Legende() {
  const styles = useStyles(creerStyles);
  return Object.entries(TYPES)
    .filter(([type]) => type !== 'standard')
    .map(([type, { mot, icone }]) => (
      <View key={type} style={styles.type}>
        <Icone nom={icone} couleur="accentTexte" taille={tailles.iconeS} />
        <Texte variante="onglet" couleur="texteDoux" maxFontSizeMultiplier={1}>{mot}</Texte>
      </View>
    ));
}

// Tout ce qui ne change pas : lettres peintes, flèches, voies, portes du mall.
function Sol({ u }) {
  const styles = useStyles(creerStyles);
  const boite = (r) => ({ position: 'absolute', left: r.x * u, top: r.y * u, width: r.l * u, height: r.h * u });
  return (
    <View style={styles.sol}>
      {LETTRES.map((l) => (
        <View key={l} style={[boite(bandeZone(l)), styles.centre]}>
          <Texte variante="solZone" couleur="marquage" maxFontSizeMultiplier={1}>
            {l}
          </Texte>
        </View>
      ))}
      {LETTRES.flatMap((l) =>
        alleesZone(l).map((milieu) => (
          <View
            key={`${l}${milieu}`}
            style={[boite({ x: cadreZone(l).x, y: milieu - ALLEE / 2, l: cadreZone(l).l, h: ALLEE }), styles.allee]}
          >
            <Icone nom={cadreZone(l).est ? 'arrow-right' : 'arrow-left'} couleur="marquage" />
            <Icone nom={cadreZone(l).est ? 'arrow-right' : 'arrow-left'} couleur="marquage" />
          </View>
        )),
      )}
      <View style={[boite({ x: VOIE_X - 0.3, y: 0, l: 0.6, h: NIVEAU.h }), styles.tiretsV]}>
        {Array.from({ length: Math.floor((NIVEAU.h * u) / (2 * tailles.tiret)) }, (_, i) => (
          <View key={i} style={styles.tiretV} />
        ))}
      </View>
      <View style={[boite({ x: 0, y: VOIE_Y - VOIE / 2, l: NIVEAU.l, h: VOIE }), styles.voieH]}>
        <View style={styles.rampe}>
          <Icone nom="arrow-right-bold" couleur="surAccent" taille={tailles.iconeS} />
          <Texte variante="corpsFort" couleur="surAccent" maxFontSizeMultiplier={1}>Entrée voitures</Texte>
        </View>
        <View style={styles.rampe}>
          <Texte variante="corpsFort" couleur="surAccent" maxFontSizeMultiplier={1}>Sortie</Texte>
          <Icone nom="arrow-right-bold" couleur="surAccent" taille={tailles.iconeS} />
        </View>
      </View>
      {ENTREES.map((entree) => (
        <Porte key={entree.id} entree={entree} u={u} />
      ))}
    </View>
  );
}

// Entrée du mall : un bloc bleu contre le mur, écrit dans le sens de la hauteur.
function Porte({ entree, u }) {
  const styles = useStyles(creerStyles);
  const epaisseur = 8 * u;
  const longueur = (2 * PLACE.h + ALLEE - 4) * u;
  return (
    <View
      accessible
      accessibilityLabel={`Entrée du mall, ${entree.nom}`}
      style={[
        styles.porte,
        { width: epaisseur, height: longueur, top: entree.y * u - longueur / 2 },
        entree.est ? styles.porteEst : styles.porteOuest,
      ]}
    >
      <View style={[styles.porteTexte, { width: longueur, transform: [{ rotate: entree.est ? '90deg' : '-90deg' }] }]}>
        <Icone nom="door-sliding-open" couleur="surMur" />
        <Texte variante="corpsFort" couleur="surMur" maxFontSizeMultiplier={1} numberOfLines={1}>
          {entree.nom}
        </Texte>
      </View>
    </View>
  );
}

// Zone non choisie : on n'écoute pas ses places, on montre seulement son compteur.
function ZoneLointaine({ lettre, u, compte, onPress }) {
  const styles = useStyles(creerStyles);
  const cadre = cadreZone(lettre);
  const libres = compte ? sommeLibres(compte) : 0;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Aller à la zone ${lettre}, ${libres} places libres`}
      onPress={onPress}
      style={{ position: 'absolute', left: cadre.x * u, top: cadre.y * u, width: cadre.l * u, height: cadre.h * u }}
    >
      {[0, 1, 2, 3, 4, 5].map((rangee) => {
        const r = rectPlace(`N1-${lettre}-${rangee * 5 + 1}`);
        return (
          <View key={rangee} style={[styles.rangee, { top: (r.y - cadre.y) * u, height: r.h * u }]}>
            {[0, 1, 2, 3, 4].map((i) => (
              <View key={i} style={[styles.caseVide, r.sens === 1 ? styles.caseHaut : styles.caseBas]} />
            ))}
          </View>
        );
      })}
      <View style={styles.plaqueZone}>
        <Texte variante="solZone" couleur="surAccent" maxFontSizeMultiplier={1}>{lettre}</Texte>
        <Texte variante="titre" couleur="surAccent" maxFontSizeMultiplier={1}>{libres} libres</Texte>
      </View>
    </Pressable>
  );
}

const creerStyles = (c) => ({
  cadre: { flex: 1, overflow: 'hidden', backgroundColor: c.sol },
  vue: { flex: 1, overflow: 'hidden' },
  niveau: { position: 'absolute', left: 0, top: 0, transformOrigin: 'top left', backgroundColor: c.sol },
  sol: { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, pointerEvents: 'none' },
  centre: { alignItems: 'center', justifyContent: 'center' },
  allee: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' },
  tiretsV: { gap: tailles.tiret, overflow: 'hidden' },
  tiretV: { height: tailles.tiret, backgroundColor: c.marquage },
  voieH: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rampe: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaces.xs,
    paddingHorizontal: espaces.m,
    paddingVertical: espaces.s,
    backgroundColor: c.accent,
  },
  porte: { position: 'absolute', alignItems: 'center', justifyContent: 'center', backgroundColor: c.mur },
  porteOuest: { left: 0, borderTopRightRadius: rayons.s, borderBottomRightRadius: rayons.s },
  porteEst: { right: 0, borderTopLeftRadius: rayons.s, borderBottomLeftRadius: rayons.s },
  porteTexte: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: espaces.s },
  rangee: { position: 'absolute', left: 0, right: 0, flexDirection: 'row' },
  caseVide: { flex: 1, borderColor: c.marquage, borderLeftWidth: traits.fin, borderRightWidth: traits.fin, backgroundColor: c.placeLibre },
  caseHaut: { borderTopWidth: traits.moyen },
  caseBas: { borderBottomWidth: traits.moyen },
  plaqueZone: {
    margin: 'auto',
    alignItems: 'center',
    paddingHorizontal: espaces.xl,
    paddingVertical: espaces.m,
    borderRadius: rayons.l,
    backgroundColor: c.accent,
  },
  barre: {
    height: BARRE,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: espaces.s,
    borderTopWidth: traits.fin,
    borderTopColor: c.surfaceHaute,
    backgroundColor: c.fond,
  },
  legende: { flex: 1, flexDirection: 'row', gap: espaces.m, paddingLeft: espaces.s },
  type: { alignItems: 'center' },
});
