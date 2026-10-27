import { describe, expect, it } from 'vitest';
import { money, moneyExact } from './money';

describe('money (D-QA-11)', () => {
  it('drops cents for whole dollars and keeps them otherwise', () => {
    expect(money(12500)).toBe('$125');
    expect(money(4950)).toBe('$49.50');
    expect(money(125000)).toBe('$1,250');
  });
  it('NG-WP-6: receipts always show cents', () => {
    expect(moneyExact(5000)).toBe('$50.00');
    expect(moneyExact(120000)).toBe('$1,200.00');
  });
});
