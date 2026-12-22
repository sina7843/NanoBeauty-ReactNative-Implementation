import { redirectSystemPath } from '../app/+native-intent';
import { resolveLink, toAppPath } from './links';
import { ROUTES } from './routes';

const OLD = '/home?notice=oldlink';

describe('deep links (PROMO 05, LEG 07, NANO-09)', () => {
  it('every notification destination opens its screen', () => {
    // The paths the server's templates (spec 3) and staff pushes open.
    const supported = [
      '/visits/v1',
      '/visits/v1/cancelled',
      '/pay/receipt/o1',
      '/wallet/gift-cards/i1',
      '/wallet/packages/i1',
      '/wallet',
      '/account/inbox/42',
      '/account/data-request',
      '/support',
      '/support/contact',
      '/offers/cmp_halloween',
      '/staff/requests/r1',
      '/staff/approvals',
      '/staff/gift-cards/i1',
      '/staff/today',
    ];
    for (const path of supported) expect(resolveLink(path, 'handoff')).toBe(path);
  });

  it('NANO-16 notification taps: NTF-05 deposit, NTF-13/14, NTF-15, NTF-16 and "Deposit applied"', () => {
    // NTF-13 / NTF-14 → PAY-11; NTF-05 deposit push, NTF-15 and NTF-09 "Deposit applied" → WAL-14; NTF-05 email → PAY-09.
    for (const path of ['/pay/etransfer/status', '/wallet/deposits/0b5c2f8e-1d2a-4c3b-9e8f-7a6b5c4d3e2f', '/pay/receipt/o1']) expect(resolveLink(path, 'handoff')).toBe(path);
    // NTF-16 → STF-44 for that reference (push path, app scheme and the text/email web link).
    expect(resolveLink('/staff/etransfers/NB-7K4Q', 'handoff')).toBe('/staff/etransfers/NB-7K4Q');
    expect(resolveLink('nanobeauty://staff/etransfers/NB-7K4Q', 'inapp')).toBe('/staff/etransfers/NB-7K4Q');
    expect(resolveLink('https://app.nanobeautystar.com/wallet/deposits/d1', 'handoff')).toBe('/wallet/deposits/d1');
    // Prepay is hand-off only (D-QA-43): PAY-11 isn't reachable in in-app mode; the deposit itself always is.
    expect(resolveLink('/pay/etransfer/status', 'inapp')).toBe(OLD);
    expect(resolveLink('/wallet/deposits/d1', 'inapp')).toBe('/wallet/deposits/d1');
    expect(resolveLink('/staff/etransfers/NB-7K4Q/x', 'handoff')).toBe(OLD);
  });

  it('accepts the app scheme and the clinic web domain; a gift link opens the in-app claim', () => {
    expect(toAppPath('nanobeauty://visits/v1')).toBe('/visits/v1');
    expect(toAppPath('nanobeauty-dev:///wallet')).toBe('/wallet');
    expect(toAppPath('https://app.nanobeautystar.com/offers/cmp_halloween?from=sms')).toBe('/offers/cmp_halloween?from=sms');
    expect(resolveLink('https://app.nanobeautystar.com/gift/ABCD-EFGH-JK23', 'handoff')).toBe('/wallet/claim?code=ABCD-EFGH-JK23');
  });

  it('NF-99: Expo Go links open the path after /-- in development only, and are checked like any other link', () => {
    const dev = (globalThis as { __DEV__?: boolean }).__DEV__;
    try {
      (globalThis as { __DEV__?: boolean }).__DEV__ = true;
      expect(resolveLink('exp://192.168.1.5:8081/--/wallet', 'handoff')).toBe('/wallet');
      expect(resolveLink('exps://u.expo.dev/--/visits/v1?x=1', 'handoff')).toBe('/visits/v1?x=1');
      expect(resolveLink('exp://192.168.1.5:8081/--/nope', 'handoff')).toBe(OLD);
      expect(resolveLink('exp://192.168.1.5:8081', 'handoff')).toBe(OLD);
      (globalThis as { __DEV__?: boolean }).__DEV__ = false;
      expect(toAppPath('exp://192.168.1.5:8081/--/wallet')).toBeNull();
      expect(resolveLink('exps://u.expo.dev/--/wallet', 'handoff')).toBe(OLD);
    } finally {
      (globalThis as { __DEV__?: boolean }).__DEV__ = dev;
    }
  });

  it('unknown, foreign, empty and mode-blocked links land on Home with "Link not found"', () => {
    expect(resolveLink('/nope', 'handoff')).toBe(OLD);
    expect(resolveLink('https://evil.example.com/visits/v1', 'handoff')).toBe(OLD);
    expect(resolveLink('http://app.nanobeautystar.com/visits/v1', 'handoff')).toBe(OLD);
    expect(resolveLink('//evil.example.com/x', 'handoff')).toBe(OLD);
    expect(resolveLink(undefined, 'handoff')).toBe(OLD);
    // D33: in-app booking screens are unreachable in hand-off; hand-off screens in in-app mode.
    expect(resolveLink('/book/time', 'handoff')).toBe(OLD);
    expect(resolveLink('/visits/v1/reschedule', undefined)).toBe(OLD);
    expect(resolveLink('/book/fresha', 'inapp')).toBe(OLD);
  });

  it('every in-app booking route stays unreachable while the mode is hand-off (the default)', () => {
    const inapp = ROUTES.filter((r) => r.bookingMode === 'inapp').map((r) => r.route.replace(/\[[^\]]+\]/g, 'x'));
    expect(inapp.length).toBeGreaterThan(5);
    for (const route of inapp) {
      expect(resolveLink(route, 'handoff')).toBe(OLD);
      expect(resolveLink(route, undefined)).toBe(OLD);
    }
  });

  it('incoming system URLs are rewritten before routing', () => {
    expect(redirectSystemPath({ path: 'https://app.nanobeautystar.com/gift/ABCDEFGHJK23', initial: true })).toBe('/wallet/claim?code=ABCDEFGHJK23');
    expect(redirectSystemPath({ path: 'nanobeauty://visits/v1', initial: false })).toBe('/visits/v1');
    expect(redirectSystemPath({ path: 'https://evil.example.com/x', initial: true })).toBe(OLD);
  });
});
