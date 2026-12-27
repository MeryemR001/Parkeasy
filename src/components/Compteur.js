// Nombre qui défile jusqu'à sa nouvelle valeur.
import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'react-native-reanimated';
import { durees } from '../theme/theme';
import Texte from './Texte';

export default function Compteur({ valeur, ...reste }) {
  const reduire = useReducedMotion();
  const [affiche, setAffiche] = useState(valeur);
  const actuel = useRef(valeur);

  useEffect(() => {
    const depart = actuel.current;
    if (reduire || depart === valeur) {
      actuel.current = valeur;
      setAffiche(valeur);
      return undefined;
    }
    const debut = Date.now();
    let image;
    const avancer = () => {
      const t = Math.min(1, (Date.now() - debut) / durees.compteur);
      actuel.current = Math.round(depart + (valeur - depart) * (1 - (1 - t) ** 3));
      setAffiche(actuel.current);
      if (t < 1) image = requestAnimationFrame(avancer);
    };
    image = requestAnimationFrame(avancer);
    return () => cancelAnimationFrame(image);
  }, [valeur, reduire]);

  return (
    <Texte style={{ fontVariant: ['tabular-nums'] }} maxFontSizeMultiplier={1} {...reste}>
      {affiche}
    </Texte>
  );
}
