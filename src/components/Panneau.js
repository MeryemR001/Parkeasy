// Panneaux d'état dessinés sur mesure. Chaque état a sa forme, comme sur la route :
// carré = libre, rond barré = occupée, losange = à vérifier. On les distingue sans la couleur.
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useTheme } from '../context/ThemeContext';
import { tailles } from '../theme/theme';

export default function Panneau({ forme, taille = tailles.iconeM }) {
  const { couleurs: c } = useTheme();
  const blanc = c.surSignal;
  const trait = { stroke: blanc, strokeWidth: 2.6, fill: 'none', strokeLinecap: 'square' };
  return (
    <Svg width={taille} height={taille} viewBox="0 0 24 24">
      {forme === 'libre' && (
        <>
          <Rect x="1" y="1" width="22" height="22" rx="3" fill={c.signalLibre} stroke={blanc} strokeWidth="1.6" />
          <Path d="M7 12.4 L10.6 16 L17 8.6" {...trait} />
        </>
      )}
      {forme === 'occupee' && (
        <>
          <Circle cx="12" cy="12" r="11" fill={c.signalOccupee} stroke={blanc} strokeWidth="1.6" />
          <Rect x="5.6" y="10" width="12.8" height="4" fill={blanc} />
        </>
      )}
      {forme === 'a_verifier' && (
        <>
          <Path d="M12 0.9 L23.1 12 L12 23.1 L0.9 12 Z" fill={c.signalAVerifier} stroke={blanc} strokeWidth="1.6" strokeLinejoin="round" />
          <Path d="M9.4 9.4 Q9.6 6.9 12 6.9 Q14.7 6.9 14.7 9.2 Q14.7 10.8 13 11.7 Q12 12.3 12 13.6" {...trait} strokeWidth={2.2} />
          <Rect x="10.8" y="15.8" width="2.4" height="2.4" fill={blanc} />
        </>
      )}
      {forme === 'hors_service' && (
        <>
          <Rect x="1" y="1" width="22" height="22" rx="3" fill={c.signalHorsService} stroke={blanc} strokeWidth="1.6" />
          <Path d="M7.5 7.5 L16.5 16.5 M16.5 7.5 L7.5 16.5" {...trait} />
        </>
      )}
      {forme === 'ma_place' && (
        <>
          <Rect x="1" y="1" width="22" height="22" rx="3" fill={c.accent} stroke={blanc} strokeWidth="1.6" />
          <Path d="M9 18.5 V6.5 H13 Q16 6.5 16 9.6 Q16 12.7 13 12.7 H9" {...trait} stroke={c.surAccent} strokeLinecap="butt" />
        </>
      )}
    </Svg>
  );
}
