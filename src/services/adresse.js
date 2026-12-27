import { PARKING } from './parkingConfig';

// Lien qui ouvre l'itinéraire dans Google Maps (application ou site).
export function lienItineraire() {
  return `https://www.google.com/maps/dir/?api=1&destination=${PARKING.latitude},${PARKING.longitude}`;
}
