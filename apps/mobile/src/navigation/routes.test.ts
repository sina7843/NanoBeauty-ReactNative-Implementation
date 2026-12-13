import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isReachable, routeMeta, ROUTES } from './routes';

describe('route table', () => {
  it('is a verbatim snapshot of the handover routes.json', () => {
    const source = join(__dirname, '../../../../reference/nano-beauty-dev-handover-v1.2.1/design-system/export/routes.json');
    if (!existsSync(source)) return; // reference pack not present in this checkout
    expect(ROUTES).toEqual(JSON.parse(readFileSync(source, 'utf8')));
  });

  it('matches group and dynamic segments', () => {
    expect(routeMeta('/home')?.screens).toBe('HOM-01..03');
    expect(routeMeta('/visits/abc123')?.screens).toBe('VIS-02,VIS-04,VIS-07');
    expect(routeMeta('/visits/abc123/reschedule')?.bookingMode).toBe('inapp');
    expect(routeMeta('/nope')).toBeUndefined();
  });
});

describe('booking mode gating (D33)', () => {
  it('blocks in-app booking routes in hand-off mode, including by deep link', () => {
    expect(isReachable('/book/time', 'handoff')).toBe(false);
    expect(isReachable('/book/fresha', 'handoff')).toBe(true);
    expect(isReachable('/book/service', 'handoff')).toBe(true);
  });

  it('blocks hand-off routes in in-app mode', () => {
    expect(isReachable('/book/fresha', 'inapp')).toBe(false);
    expect(isReachable('/book/time', 'inapp')).toBe(true);
  });

  it('defaults to hand-off when settings are not loaded', () => {
    expect(isReachable('/book/time', undefined)).toBe(false);
    expect(isReachable('/book/how-it-works', undefined)).toBe(true);
  });

  it('NANO-16: PAY-10 / PAY-11 are hand-off routes from the v1.3 table, not added to the handover snapshot', () => {
    expect(routeMeta('/pay/etransfer')?.screens).toBe('PAY-10');
    expect(routeMeta('/pay/etransfer/status')?.screens).toBe('PAY-11');
    expect(isReachable('/pay/etransfer', 'handoff')).toBe(true);
    expect(isReachable('/pay/etransfer/status', 'inapp')).toBe(false);
    expect(ROUTES.some((r) => r.route.startsWith('/pay/etransfer'))).toBe(false);
  });

  it('NANO-17: PRC-01 /prices, RES-01 /results and STF-48 /staff/results are traced in the v1.4 additions', () => {
    expect(routeMeta('/prices')?.screens).toBe('PRC-01');
    expect(routeMeta('/results')?.screens).toBe('RES-01');
    expect(routeMeta('/staff/results')?.screens).toBe('STF-48');
    expect(isReachable('/prices', 'handoff')).toBe(true);
    expect(isReachable('/results', 'inapp')).toBe(true);
  });

  it('NANO-17: PAY-12 /pay/choose is a hand-off, sign-in route traced in the v1.4 additions', () => {
    expect(routeMeta('/pay/choose')?.screens).toBe('PAY-12');
    expect(routeMeta('/pay/choose')?.signIn).toBe(true);
    expect(isReachable('/pay/choose', 'handoff')).toBe(true);
    expect(isReachable('/pay/choose', 'inapp')).toBe(false);
  });

  it('treats unknown paths as unreachable', () => {
    expect(isReachable('/book/does-not-exist', 'handoff')).toBe(false);
  });
});
