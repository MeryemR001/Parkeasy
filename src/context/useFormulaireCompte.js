// Logique commune à la connexion et à l'inscription : vérifier, envoyer, afficher l'erreur.
import { useCallback, useEffect, useRef, useState } from 'react';
import { messageErreur } from '../services/erreurs';

export function useFormulaireCompte(action, valider) {
  const [erreur, setErreur] = useState(null);
  const [enCours, setEnCours] = useState(false);
  const monte = useRef(true);
  useEffect(() => {
    monte.current = true;
    return () => {
      monte.current = false;
    };
  }, []);

  const envoyer = useCallback(
    async (donnees) => {
      setErreur(null);
      setEnCours(true);
      try {
        valider(donnees);
        await action(donnees);
      } catch (e) {
        if (monte.current) setErreur(messageErreur(e));
      }
      // Après une connexion réussie, l'écran a déjà disparu.
      if (monte.current) setEnCours(false);
    },
    [action, valider],
  );
  return { erreur, enCours, envoyer };
}
