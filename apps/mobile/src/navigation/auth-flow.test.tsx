import * as SecureStore from 'expo-secure-store';
import { router as expoRouter } from 'expo-router';
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { join } from 'node:path';

jest.mock('expo-application', () => ({ nativeApplicationVersion: '1.0.0', applicationId: 'com.nanobeauty.app.dev' }));
jest.mock('../config/env', () => ({ getEnv: () => ({ appVariant: 'development', apiUrl: 'http://api.test' }) }));
jest.mock('../settings/useSettings', () => ({
  useSettings: () => ({ data: undefined, isPending: false, isError: true, refetch: jest.fn() }),
}));

const APP_DIR = join(__dirname, '../app');
jest.setTimeout(30_000);

type Handler = (body: Record<string, unknown>, auth: string | null) => { status: number; body?: unknown };

/** A scripted API: each route answers like the real server (see apps/api/src/auth/auth.test.ts). */
function scriptApi(routes: Record<string, Handler>) {
  const calls: string[] = [];
  global.fetch = jest.fn(async (url: string, init: { method?: string; body?: string; headers?: Record<string, string> }) => {
    const path = url.replace('http://api.test', '');
    const key = `${init.method ?? 'GET'} ${path}`;
    calls.push(key);
    const handler = routes[key];
    const result = handler ? handler(init.body ? JSON.parse(init.body) : {}, init.headers?.authorization ?? null) : { status: 404, body: envelope('not_found') };
    return new Response(result.body === undefined ? null : JSON.stringify(result.body), {
      status: result.status,
      headers: { 'content-type': 'application/json' },
    });
  }) as unknown as typeof fetch;
  return calls;
}
const envelope = (code: string, extra: object = {}) => ({ error: { code, message: code, requestId: 'req-1', ...extra } });
const tokens = { accessToken: 'acc', refreshToken: 'ref', accessExpiresAt: '2026-10-06T17:15:00.000Z', sessionExpiresAt: '2026-11-05T17:00:00.000Z' };
const me = (next: string) => ({
  customer: { id: 'c1', phone: '+16045550123', firstName: 'Maria', lastName: 'Chen', email: null },
  consents: [],
  roles: [],
  permissions: [],
  next,
  sessionExpiresAt: tokens.sessionExpiresAt,
});

describe('sign-in flow on the real screens (AUT-01 → AUT-05)', () => {
  it('a test user completes OTP sign-in, consents, profile and the account match', async () => {
    let step = 'consents';
    let tries = 0;
    const calls = scriptApi({
      'POST /v1/auth/otp/start': () => ({
        status: 200,
        body: { challengeId: '7b0a1f2e-3c4d-4e5f-8a9b-0c1d2e3f4a5b', sentTo: '(604) •••-••23', expiresAt: '2026-10-06T17:05:00.000Z', resendAvailableAt: '2026-10-06T17:00:30.000Z' },
      }),
      'POST /v1/auth/otp/verify': (body) =>
        body.code === '123456'
          ? { status: 200, body: { ...tokens, next: 'consents' } }
          : { status: 401, body: envelope('code_wrong', { attemptsLeft: 2 - tries++ }) },
      'GET /v1/me': (_b, auth) => (auth === 'Bearer acc' ? { status: 200, body: me(step) } : { status: 401, body: envelope('unauthorized') }),
      'POST /v1/me/consents': (body) => {
        expect(body).toEqual({ terms: true, transactional: true, marketing: false });
        step = 'profile';
        return { status: 200, body: me(step) };
      },
      'PUT /v1/me/profile': (body) => {
        expect(body).toEqual({ firstName: 'Maria', lastName: 'Chen', email: null });
        step = 'match';
        return { status: 200, body: me(step) };
      },
      'POST /v1/me/legacy-match': () => ({
        status: 200,
        body: { state: 'matched', sample: true, items: [{ kind: 'credit', title: 'Clinic credit', value: '$40' }] },
      }),
      'POST /v1/me/legacy-match/decision': (body) => {
        expect(body).toEqual({ decision: 'looks_right' });
        step = 'done';
        return { status: 200, body: { reference: 'NB-M1234ABCD', status: 'awaiting_clinic' } };
      },
    });

    const router = renderRouter(APP_DIR, { initialUrl: '/auth/phone' });

    // AUT-01: invalid number is caught locally; a valid one sends the code.
    fireEvent.changeText(await screen.findByLabelText('Mobile number'), '(604) 555-01');
    fireEvent.press(screen.getByRole('button', { name: 'Send code' }));
    expect(await screen.findByText('Enter a 10-digit Canadian mobile number')).toBeTruthy();
    fireEvent.changeText(screen.getByLabelText('Mobile number'), '(604) 555-0123');
    fireEvent.press(screen.getByRole('button', { name: 'Send code' }));

    // AUT-02: wrong code keeps tries visible, right code signs in.
    const otp = await screen.findByLabelText('Verification code');
    expect(screen.getByText('Sent to (604) •••-••23')).toBeTruthy();
    fireEvent.changeText(otp, '000000');
    expect(await screen.findByText("That code didn't match. You have 2 tries left.")).toBeTruthy();
    fireEvent.changeText(screen.getByLabelText('Verification code'), '123456');

    // AUT-03: Continue needs the two required choices; offers stays unticked.
    expect(await screen.findByText('Welcome to Nano Beauty')).toBeTruthy();
    // R5-DS-6: Continue is enabled; pressing it with nothing ticked marks both required rows and posts nothing.
    fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    expect(screen.getAllByText('Tick this to continue')).toHaveLength(2);
    expect(calls).not.toContain('POST /v1/me/consents');
    fireEvent.press(screen.getByRole('checkbox', { name: 'I agree to the Terms of Service and Privacy Policy, Required' }));
    fireEvent.press(screen.getByRole('checkbox', { name: 'Text me codes and appointment updates, Required' }));
    fireEvent.press(screen.getByRole('button', { name: 'Continue' }));

    // AUT-04
    expect(await screen.findByText('About you')).toBeTruthy();
    fireEvent.changeText(screen.getByLabelText('First name'), 'Maria');
    fireEvent.changeText(screen.getByLabelText('Last name'), 'Chen');
    fireEvent.press(screen.getByRole('button', { name: 'Finish' }));

    // AUT-05: sample records are labelled; "Looks right" goes Home.
    expect(await screen.findByText('We found your account')).toBeTruthy();
    expect(screen.getByText('Sample records')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Looks right' }));
    await waitFor(() => expect(router.getPathname()).toBe('/home'));
    expect(await screen.findByRole('button', { name: 'Account' })).toBeTruthy();

    expect(calls).toEqual(
      expect.arrayContaining(['POST /v1/auth/otp/start', 'POST /v1/auth/otp/verify', 'POST /v1/me/consents', 'PUT /v1/me/profile', 'POST /v1/me/legacy-match/decision']),
    );
  });

  it('too many attempts shows the 10-minute pause (AUT-08 limited)', async () => {
    scriptApi({
      'POST /v1/auth/otp/start': () => ({ status: 429, body: envelope('rate_limited', { retryAfterSeconds: 600 }) }),
    });
    const r = renderRouter(APP_DIR, { initialUrl: '/auth/phone' });
    fireEvent.changeText(await screen.findByLabelText('Mobile number'), '6045550123');
    fireEvent.press(screen.getByRole('button', { name: 'Send code' }));
    expect(await screen.findByText('Too many code attempts')).toBeTruthy();
    // R4-ENT-4: always a way out — without a clinic phone it reads "Contact the clinic" and opens SUP-03.
    fireEvent.press(screen.getByRole('button', { name: /^(Contact|Call) the clinic$/ }));
    await waitFor(() => expect(r.getPathname()).toBe('/support/contact'));
  });

  it('offline: no code was sent, and the person can try again', async () => {
    global.fetch = jest.fn(async () => {
      throw new TypeError('Network request failed');
    }) as unknown as typeof fetch;
    renderRouter(APP_DIR, { initialUrl: '/auth/phone' });
    fireEvent.changeText(await screen.findByLabelText('Mobile number'), '6045550123');
    fireEvent.press(screen.getByRole('button', { name: 'Send code' }));
    expect(await screen.findByText('We couldn’t reach Nano Beauty. Check your connection and try again; no code was sent.')).toBeTruthy();
  });

  it('an ended session lands on "Please sign in again" (AUT-08 expired)', async () => {
    renderRouter(APP_DIR, { initialUrl: '/auth/code?reason=expired' });
    expect(await screen.findByText('Please sign in again')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeTruthy();
  });

  it('NG-FE-10: "Use a different number" goes back to the same phone screen, number kept; Close then leaves in one tap', async () => {
    scriptApi({
      'POST /v1/auth/otp/start': () => ({
        status: 200,
        body: { challengeId: '7b0a1f2e-3c4d-4e5f-8a9b-0c1d2e3f4a5b', sentTo: '(604) •••-••23', expiresAt: '2026-10-06T17:05:00.000Z', resendAvailableAt: '2026-10-06T17:00:30.000Z' },
      }),
    });
    const router = renderRouter(APP_DIR, { initialUrl: '/home' });
    await act(async () => expoRouter.push('/auth/phone'));
    fireEvent.changeText(await screen.findByLabelText('Mobile number'), '(604) 555-0123');
    fireEvent.press(screen.getByRole('button', { name: 'Send code' }));
    expect(await screen.findByLabelText('Verification code')).toBeTruthy();
    fireEvent.press(screen.getByText('Use a different number'));
    await waitFor(() => expect(router.getPathname()).toBe('/auth/phone'));
    expect(screen.getByDisplayValue('(604) 555-0123')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(router.getPathname()).toBe('/home'));
  });

  it('NG-FE-14: the code screen without a challenge goes to the phone screen, not "Too many code attempts"', async () => {
    const router = renderRouter(APP_DIR, { initialUrl: '/auth/code' });
    await waitFor(() => expect(router.getPathname()).toBe('/auth/phone'));
    expect(await screen.findByRole('button', { name: 'Send code' })).toBeTruthy();
    expect(screen.queryByText('Too many code attempts')).toBeNull();
  });

  it('NG-FE-15: a server error is "Something went wrong", not "No connection" (AUT-01 and AUT-02)', async () => {
    let verify = 0;
    scriptApi({
      'POST /v1/auth/otp/start': (body) =>
        body.phone === '+16045550199'
          ? { status: 500, body: envelope('internal_error') }
          : { status: 200, body: { challengeId: '7b0a1f2e-3c4d-4e5f-8a9b-0c1d2e3f4a5b', sentTo: '(604) •••-••23', expiresAt: '2026-10-06T17:05:00.000Z', resendAvailableAt: '2026-10-06T17:00:30.000Z' } },
      'POST /v1/auth/otp/verify': () => (verify++, { status: 503, body: envelope('internal_error') }),
    });
    renderRouter(APP_DIR, { initialUrl: '/auth/phone' });
    fireEvent.changeText(await screen.findByLabelText('Mobile number'), '6045550199');
    fireEvent.press(screen.getByRole('button', { name: 'Send code' }));
    expect(await screen.findByText('Something went wrong')).toBeTruthy();
    expect(screen.queryByText('No connection')).toBeNull();
    fireEvent.changeText(screen.getByLabelText('Mobile number'), '6045550123');
    fireEvent.press(screen.getByRole('button', { name: 'Send code' }));
    fireEvent.changeText(await screen.findByLabelText('Verification code'), '123456');
    expect(await screen.findByText('Something went wrong')).toBeTruthy();
    expect(screen.queryByText('No connection')).toBeNull();
    expect(verify).toBe(1);
  });

  it('S1: Persian or Arabic-Indic digits are accepted and sent as ASCII E.164', async () => {
    const sent: unknown[] = [];
    scriptApi({
      'POST /v1/auth/otp/start': (body) => (sent.push(body.phone), { status: 429, body: envelope('rate_limited') }),
    });
    renderRouter(APP_DIR, { initialUrl: '/auth/phone' });
    fireEvent.changeText(await screen.findByLabelText('Mobile number'), '(۶۰۴) ۵۵۵-۰۱۲۳');
    fireEvent.press(screen.getByRole('button', { name: 'Send code' }));
    expect(await screen.findByText('Too many code attempts')).toBeTruthy();
    expect(screen.queryByText(/valid/i)).toBeNull();
    expect(sent).toEqual(['+16045550123']);
  });

  it('429 without a wait shows the pause, never "try again in 0 seconds"', async () => {
    scriptApi({ 'POST /v1/auth/otp/start': () => ({ status: 429, body: envelope('rate_limited') }) });
    renderRouter(APP_DIR, { initialUrl: '/auth/phone' });
    fireEvent.changeText(await screen.findByLabelText('Mobile number'), '6045550123');
    fireEvent.press(screen.getByRole('button', { name: 'Send code' }));
    expect(await screen.findByText('Too many code attempts')).toBeTruthy();
  });
});

describe('unfinished sign-up is resumed (FE-1)', () => {
  const saveSession = () => SecureStore.setItemAsync('nano.session.v2', JSON.stringify(tokens));
  afterEach(() => SecureStore.deleteItemAsync('nano.session.v2'));

  it('leaving at consents and relaunching opens consents again, with no way back into the app', async () => {
    await saveSession();
    scriptApi({ 'GET /v1/me': () => ({ status: 200, body: me('consents') }) });
    const router = renderRouter(APP_DIR, { initialUrl: '/home' });
    expect(await screen.findByText('Welcome to Nano Beauty')).toBeTruthy();
    await waitFor(() => expect(router.getPathname()).toBe('/auth/consents'));
  });

  it('NG-FE-11: each sign-up step navigates exactly once', async () => {
    await saveSession();
    let step = 'consents';
    scriptApi({
      'GET /v1/me': () => ({ status: 200, body: me(step) }),
      'POST /v1/me/consents': () => {
        step = 'profile';
        return { status: 200, body: me(step) };
      },
    });
    const replace = jest.spyOn(expoRouter, 'replace');
    try {
      const router = renderRouter(APP_DIR, { initialUrl: '/auth/consents' });
      expect(await screen.findByText('Welcome to Nano Beauty')).toBeTruthy();
      fireEvent.press(screen.getByRole('checkbox', { name: 'I agree to the Terms of Service and Privacy Policy, Required' }));
      fireEvent.press(screen.getByRole('checkbox', { name: 'Text me codes and appointment updates, Required' }));
      replace.mockClear();
      fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
      await waitFor(() => expect(router.getPathname()).toBe('/auth/profile'));
      expect(replace.mock.calls.filter(([href]) => href === '/auth/profile')).toHaveLength(1);
    } finally {
      replace.mockRestore();
    }
  });

  it('NG-FE-17: Try again after a failed decision re-sends the decision, it does not reload the match', async () => {
    await saveSession();
    let decisions = 0;
    const calls = scriptApi({
      // Once the decision is recorded the server reports sign-up as finished.
      'GET /v1/me': () => ({ status: 200, body: me(decisions >= 2 ? 'done' : 'match') }),
      'POST /v1/me/legacy-match': () => ({ status: 200, body: { state: 'matched', sample: true, items: [{ kind: 'credit', title: 'Clinic credit', value: '$40' }] } }),
      'POST /v1/me/legacy-match/decision': (body) => {
        expect(body).toEqual({ decision: 'looks_right' });
        return ++decisions === 1 ? { status: 500, body: envelope('internal_error') } : { status: 200, body: { reference: 'NB-M1234ABCD', status: 'awaiting_clinic' } };
      },
    });
    const router = renderRouter(APP_DIR, { initialUrl: '/auth/match' });
    fireEvent.press(await screen.findByRole('button', { name: 'Looks right' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(router.getPathname()).toBe('/home'));
    expect(decisions).toBe(2);
    expect(calls.filter((c) => c === 'POST /v1/me/legacy-match')).toHaveLength(1);
  });

  it('R5-AUT-1: AUT-03 and AUT-04 have a header Back that asks "Leave sign-up?"', async () => {
    await saveSession();
    for (const step of ['consents', 'profile'] as const) {
      scriptApi({ 'GET /v1/me': () => ({ status: 200, body: me(step) }) });
      const view = renderRouter(APP_DIR, { initialUrl: `/auth/${step}` });
      await screen.findByText(step === 'consents' ? 'Welcome to Nano Beauty' : 'About you');
      expect(screen.queryByText('Leave sign-up?')).toBeNull();
      fireEvent.press(screen.getByRole('button', { name: 'Back' }));
      expect(await screen.findByText('Leave sign-up?')).toBeTruthy();
      expect(view.getPathname()).toBe(`/auth/${step}`);
      view.unmount();
    }
  });

  it('a deep link while the profile step is pending goes to the profile step', async () => {
    await saveSession();
    scriptApi({ 'GET /v1/me': () => ({ status: 200, body: { ...me('profile'), customer: { ...me('profile').customer, firstName: null, lastName: null } } }) });
    const router = renderRouter(APP_DIR, { initialUrl: '/treatments' });
    await waitFor(() => expect(router.getPathname()).toBe('/auth/profile'));
    expect(await screen.findByText('About you')).toBeTruthy();
  });
});
