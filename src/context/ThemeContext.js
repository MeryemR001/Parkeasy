// Thème sombre ou clair, disponible dans toute l'application.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { StyleSheet } from 'react-native';
import { ecrireTheme, lireTheme } from '../services/stockage';
import { themes } from '../theme/theme';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [nom, setNom] = useState(null); // null = pas encore lu

  useEffect(() => {
    lireTheme().then((lu) => setNom(themes[lu] ? lu : 'clair'));
  }, []);

  const basculerTheme = useCallback(() => {
    setNom((actuel) => {
      const suivant = actuel === 'sombre' ? 'clair' : 'sombre';
      ecrireTheme(suivant);
      return suivant;
    });
  }, []);

  const valeur = useMemo(
    () => ({ couleurs: themes[nom ?? 'clair'], estSombre: nom === 'sombre', pret: nom !== null, basculerTheme }),
    [nom, basculerTheme],
  );
  return <ThemeContext.Provider value={valeur}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);

// Crée les styles d'un composant avec les couleurs du thème actif.
export function useStyles(creerStyles) {
  const { couleurs } = useTheme();
  return useMemo(() => StyleSheet.create(creerStyles(couleurs)), [creerStyles, couleurs]);
}
