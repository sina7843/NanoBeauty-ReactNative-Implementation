import { shownPrice } from './offerClock';

describe('R4-TRT-1 shown price', () => {
  it('an ended promo falls back to the regular price', () => {
    const s = { price: { kind: 'fixed' as const, amount: 400 }, promo: { amount: 320, was: 400, endsAt: '2026-11-01T06:59:00.000Z' } };
    expect(shownPrice(s, Date.parse('2026-10-20T12:00:00Z'))).toEqual({ kind: 'promo', amount: 320, was: 400, endsAt: '2026-11-01T06:59:00.000Z' });
    expect(shownPrice(s, Date.parse('2026-11-01T07:00:00Z'))).toEqual({ kind: 'fixed', amount: 400 });
    expect(shownPrice({ price: s.price, promo: null }, 0)).toEqual(s.price);
  });
});
