// Rappel local : une notification 4 h après le début (ou la dernière confirmation).
// C'est une notification locale : elle marche dans Expo Go, sans serveur.
import { Platform } from 'react-native';
import { DELAI_RAPPEL } from './parkingConfig';

const CANAL = 'rappels';

// Les notifications n'existent pas sur le web : on charge le module seulement sur téléphone.
const Notifications = Platform.OS === 'web' ? null : require('expo-notifications');

Notifications?.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function annulerRappel() {
  await Notifications?.cancelAllScheduledNotificationsAsync();
}

// Renvoie false seulement si l'utilisateur a refusé les notifications.
export async function programmerRappel(numero, confirmeLe) {
  if (!Notifications) return true; // sur le web, le rappel s'affiche dans l'application
  if (Platform.OS === 'android') {
    // Android demande un canal avant la permission.
    await Notifications.setNotificationChannelAsync(CANAL, {
      name: 'Rappels de stationnement',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
  const { granted } = await Notifications.requestPermissionsAsync();
  if (!granted) return false;

  await annulerRappel(); // jamais deux rappels en même temps
  const secondes = Math.round((confirmeLe + DELAI_RAPPEL - Date.now()) / 1000);
  if (secondes <= 0) return true; // le rappel est déjà affiché dans « Ma place »

  await Notifications.scheduleNotificationAsync({
    content: {
      title: `Toujours garé en ${numero} ?`,
      body: 'Répondez dans les 30 minutes, sinon la place sera « à vérifier ».',
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: secondes,
      channelId: CANAL,
    },
  });
  return true;
}
