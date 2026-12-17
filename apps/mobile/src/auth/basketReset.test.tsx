import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, waitFor } from '@testing-library/react-native';
import * as SecureStore from 'expo-secure-store';
import { basket } from '../booking/basket';
import { AuthProvider, useAuth } from './AuthProvider';

// NF-04 (QA-GATE B): the booking basket never carries over to the next person on a shared phone. Sign-out and a
// server-ended session clear it; signing in (the BOOK 17 sign-in detour) keeps it.

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('../platform/push', () => ({ unregisterPushDevice: jest.fn(async () => undefined) }));
jest.mock('../config/env', () => ({ getEnv: () => ({ appVariant: 'development', apiUrl: 'http://api.test' }) }));

const TOKENS = { accessToken: 'acc', refreshToken: 'ref', accessExpiresAt: '2099-01-01T00:00:00.000Z', sessionExpiresAt: '2099-01-01T00:00:00.000Z' };
const ME = { customer: { id: 'c1', phone: '+16045550123', firstName: 'Maria', lastName: 'Chen', email: null }, consents: [], roles: [], permissions: [], next: 'done', sessionExpiresAt: '2099-01-01T00:00:00.000Z' };
let meStatus = 200;

function mount() {
  let auth: ReturnType<typeof useAuth> | null = null;
  const Probe = () => {
    auth = useAuth();
    return null;
  };
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AuthProvider>
        <Probe />
      </AuthProvider>
    </QueryClientProvider>,
  );
  return () => auth!;
}

beforeEach(async () => {
  meStatus = 200;
  basket.clear();
  await SecureStore.deleteItemAsync('nano.session.v2');
  global.fetch = jest.fn(async (url: string) => {
    if (url.endsWith('/v1/me') && meStatus !== 200) {
      return new Response(JSON.stringify({ error: { code: 'session_expired', message: 'x', requestId: 'r' } }), { status: 401, headers: { 'content-type': 'application/json' } });
    }
    return new Response(JSON.stringify(url.endsWith('/v1/me') ? ME : {}), { status: 200, headers: { 'content-type': 'application/json' } });
  }) as unknown as typeof fetch;
});

it('sign-out clears the basket', async () => {
  await SecureStore.setItemAsync('nano.session.v2', JSON.stringify(TOKENS));
  const auth = mount();
  await waitFor(() => expect(auth().status).toBe('signedIn'));
  basket.ensure('svc_hifu');
  await act(() => auth().signOut());
  expect(basket.get()).toEqual([]);
});

it('a session the server ended clears the basket', async () => {
  await SecureStore.setItemAsync('nano.session.v2', JSON.stringify(TOKENS));
  const auth = mount();
  await waitFor(() => expect(auth().ready).toBe(true));
  basket.ensure('svc_hifu');
  meStatus = 401;
  await act(async () => {
    await auth().session.authed('/v1/me').catch(() => undefined);
  });
  expect(auth().status).toBe('guest');
  expect(basket.get()).toEqual([]);
});

it('the sign-in detour keeps the basket', async () => {
  const auth = mount();
  await waitFor(() => expect(auth().status).toBe('guest'));
  basket.ensure('svc_hifu');
  await act(async () => {
    await auth().completeSignIn(TOKENS);
  });
  expect(auth().status).toBe('signedIn');
  expect(basket.get()).toEqual([{ serviceId: 'svc_hifu' }]);
});
