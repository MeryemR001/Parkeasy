// Utilisateur connecté : connexion, inscription, déconnexion.
import { createContext, useContext, useEffect, useMemo, useReducer } from 'react';
import { service } from '../services';

const AuthContext = createContext(null);

const etatInitial = { utilisateur: null, chargement: true };

function reducteur(etat, action) {
  switch (action.type) {
    case 'UTILISATEUR':
      return { utilisateur: action.utilisateur, chargement: false };
    default:
      return etat;
  }
}

export function AuthProvider({ children }) {
  const [etat, dispatch] = useReducer(reducteur, etatInitial);

  useEffect(
    () => service.ecouterUtilisateur((utilisateur) => dispatch({ type: 'UTILISATEUR', utilisateur })),
    [],
  );

  const valeur = useMemo(
    () => ({
      ...etat,
      estAdmin: etat.utilisateur?.role === 'admin',
      connecter: service.connecter,
      inscrire: service.inscrire,
      deconnecter: service.deconnecter,
      // Avec Firebase seulement
      verifierEmail: service.verifierEmail,
      renvoyerEmail: service.renvoyerEmail,
      annulerInscription: service.annulerInscription,
    }),
    [etat],
  );
  return <AuthContext.Provider value={valeur}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
