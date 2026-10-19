import { describe, expect, it } from 'vitest';
import { monthStart, periodRange } from './periods';

const TZ = 'America/Vancouver';

describe('report periods (NG-ST-24 g)', () => {
  it('starts months at the clinic’s midnight, not UTC', () => {
    // 1 Jul 2026 00:00 PDT is 07:00 UTC; the expected instant comes from the same Intl rules, not a fixed offset (D-QA-13).
    const start = monthStart(2026, 6, TZ);
    const wall = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(start));
    expect(wall).toBe('1 Jul, 00:00');
  });

  it('gives this month, the same span before it, and six monthly buckets', () => {
    const now = Date.parse('2026-07-15T19:00:00Z');
    const r = periodRange('this_month', now, TZ);
    expect(r.from).toBe(monthStart(2026, 6, TZ));
    expect(r.to).toBe(now);
    expect(r.prev.from).toBe(monthStart(2026, 5, TZ));
    expect(r.prev.to - r.prev.from).toBe(now - r.from);
    expect(r.buckets).toHaveLength(6);
    expect(r.buckets[0]!.from).toBe(monthStart(2026, 1, TZ));
    expect(r.buckets[5]!.to).toBe(now);
  });

  it('last month ends where this month starts', () => {
    const now = Date.parse('2026-07-15T19:00:00Z');
    const r = periodRange('last_month', now, TZ);
    expect(r.from).toBe(monthStart(2026, 5, TZ));
    expect(r.to).toBe(monthStart(2026, 6, TZ));
  });
});
