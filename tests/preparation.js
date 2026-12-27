// Les tests n'utilisent jamais le vrai projet Firebase, même si .env est rempli.
Object.keys(process.env)
  .filter((cle) => cle.startsWith('EXPO_PUBLIC_FIREBASE_'))
  .forEach((cle) => delete process.env[cle]);

// Remplace les modules du téléphone pendant les tests.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
// Animations : pendant les tests, elles arrivent tout de suite à la fin.
jest.mock('react-native-worklets', () => ({ scheduleOnRN: (action, ...valeurs) => action(...valeurs) }));
jest.mock('react-native-reanimated', () => {
  const { View } = require('react-native');
  const { useRef } = require('react');
  const effet = { duration: () => effet };
  return {
    __esModule: true,
    default: { View, createAnimatedComponent: (Composant) => Composant },
    Easing: { out: () => {}, in: () => {}, inOut: () => {}, cubic: () => {} },
    FadeInUp: effet,
    FadeOutUp: effet,
    useSharedValue: (valeur) => useRef({ value: valeur }).current,
    useAnimatedProps: (calculer) => calculer(),
    useReducedMotion: () => true,
    withDelay: (_attente, valeur) => valeur,
    useAnimatedStyle: (calculer) => calculer(),
    withTiming: (valeur, _options, fin) => {
      fin?.(true);
      return valeur;
    },
  };
});
// Les gestes à deux doigts ne se testent que sur un vrai écran.
jest.mock('react-native-gesture-handler', () => {
  const geste = new Proxy({}, { get: () => () => geste });
  return {
    GestureHandlerRootView: require('react-native').View,
    GestureDetector: ({ children }) => children,
    Gesture: { Pan: () => geste, Pinch: () => geste, Simultaneous: () => geste },
  };
});
jest.mock('expo-crypto', () => ({ getRandomBytes: (n) => new Uint8Array(require('crypto').randomBytes(n)) }));
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(async () => {}),
  notificationAsync: jest.fn(async () => {}),
  ImpactFeedbackStyle: { Light: 'light' },
  NotificationFeedbackType: { Success: 'success', Error: 'error' },
}));
jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => {}),
  requestPermissionsAsync: jest.fn(async () => ({ granted: true })),
  scheduleNotificationAsync: jest.fn(async () => 'id'),
  cancelAllScheduledNotificationsAsync: jest.fn(async () => {}),
  SchedulableTriggerInputTypes: { TIME_INTERVAL: 'timeInterval' },
  AndroidImportance: { HIGH: 4 },
}));
jest.mock('expo-network', () => ({ useNetworkState: jest.fn(() => ({ isConnected: true })) }));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
