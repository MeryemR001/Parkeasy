// Petites fonctions d'affichage : durées et dates.

const deuxChiffres = (n) => String(n).padStart(2, '0');

// 3 725 000 ms -> « 01:02:05 »
export function formaterChrono(ms) {
  const secondes = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(secondes / 3600);
  const m = Math.floor((secondes % 3600) / 60);
  return `${deuxChiffres(h)}:${deuxChiffres(m)}:${deuxChiffres(secondes % 60)}`;
}

// 3 725 000 ms -> « 1 h 02 »
export function formaterDuree(ms) {
  const minutes = Math.max(0, Math.floor(ms / 60000));
  if (minutes < 1) return 'moins d’1 min';
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${deuxChiffres(minutes % 60)}`;
}

export function formaterHeure(ms) {
  const d = new Date(ms);
  return `${deuxChiffres(d.getHours())}:${deuxChiffres(d.getMinutes())}`;
}

const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

export function formaterDate(ms) {
  const d = new Date(ms);
  return `${d.getDate()} ${MOIS[d.getMonth()]} ${d.getFullYear()}`;
}
