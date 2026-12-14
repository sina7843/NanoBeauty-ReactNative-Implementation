// Official Jest mocks for native modules that jest-expo doesn't cover.
jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('@react-native-community/netinfo', () => require('@react-native-community/netinfo/jest/netinfo-mock.js'));
// In-memory secure store so session persistence can be exercised in tests.
jest.mock('expo-secure-store', () => {
  const data = new Map<string, string>();
  return {
    AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 0,
    getItemAsync: jest.fn(async (key: string) => data.get(key) ?? null),
    setItemAsync: jest.fn(async (key: string, value: string) => void data.set(key, value)),
    deleteItemAsync: jest.fn(async (key: string) => void data.delete(key)),
  };
});
// expo-notifications: permission undetermined, no push token, and a tap can be simulated from a test.
jest.mock('expo-notifications', () => {
  const listeners = new Set<(mockResponse: unknown) => void>();
  return {
    getPermissionsAsync: jest.fn(async () => ({ status: 'undetermined' })),
    requestPermissionsAsync: jest.fn(async () => ({ status: 'undetermined' })),
    getExpoPushTokenAsync: jest.fn(async () => ({ data: 'ExponentPushToken[test]' })),
    setNotificationHandler: jest.fn(),
    setNotificationChannelAsync: jest.fn(async () => null),
    AndroidImportance: { HIGH: 5 },
    getLastNotificationResponseAsync: jest.fn(async () => null),
    addNotificationResponseReceivedListener: jest.fn((fn: (mockResponse: unknown) => void) => {
      listeners.add(fn);
      return { remove: () => listeners.delete(fn) };
    }),
    __tap: (href: string, recipient?: string) => listeners.forEach((fn) => fn({ notification: { request: { identifier: `n-${Math.random()}`, content: { data: { href, ...(recipient ? { recipient } : {}) } } } } })),
  };
});

// PAY-09 "Share or save PDF" (R5-PAY-1): no native print or share module under jest; the file is a fake cache path.
jest.mock('expo-print', () => ({ printToFileAsync: jest.fn(async () => ({ uri: 'file:///cache/Print/receipt.pdf', numberOfPages: 1 })) }));
jest.mock('expo-sharing', () => ({ isAvailableAsync: jest.fn(async () => true), shareAsync: jest.fn(async () => undefined) }));

// @stripe/stripe-react-native (D-QA-46): no native module under jest. Platform pay unsupported unless a test says so;
// sheets finish successfully unless a test says otherwise.
jest.mock('@stripe/stripe-react-native', () => ({
  initStripe: jest.fn(async () => undefined),
  isPlatformPaySupported: jest.fn(async () => false),
  initPaymentSheet: jest.fn(async () => ({})),
  presentPaymentSheet: jest.fn(async () => ({})),
  confirmPlatformPayPayment: jest.fn(async () => ({})),
  PlatformPay: { PaymentType: { Immediate: 'Immediate' } },
}));
