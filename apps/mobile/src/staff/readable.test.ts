import { auditItemName, closureRanges, expandRange, fieldLabel, fieldValue, groupWeekly, humanize, splitDiff } from './readable';

describe('STF-31 hours and closures (NG-DS-18)', () => {
  it('groups consecutive days with the same times, Monday first', () => {
    const weekly = [1, 2, 3, 4, 5].map((day) => ({ day, opens: '10:00', closes: '19:00' })).concat([{ day: 6, opens: '10:00', closes: '17:00' }]);
    expect(groupWeekly(weekly).map(({ title, value }) => [title, value])).toEqual([
      ['Mon–Fri', '10:00–19:00'],
      ['Saturday', '10:00–17:00'],
      ['Sunday', null],
    ]);
  });
  it('closure days become ranges and back', () => {
    expect(closureRanges(['2026-12-26', '2026-12-24', '2026-12-25', '2027-01-01'])).toEqual([
      { start: '2026-12-24', end: '2026-12-26' },
      { start: '2027-01-01', end: '2027-01-01' },
    ]);
    expect(expandRange({ start: '2026-12-24', end: '2026-12-26' })).toEqual(['2026-12-24', '2026-12-25', '2026-12-26']);
    expect(expandRange({ start: '2026-12-26', end: '2026-12-24' })).toEqual([]);
  });
});

describe('readable staff values', () => {
  it('turns audit item keys into names', () => {
    expect(auditItemName('service:svc_new_service_3e48')).toEqual({ type: 'Treatment', name: 'New service' });
    expect(auditItemName('promo:HALLO26')).toEqual({ type: 'Promo code', name: 'HALLO26' });
    expect(auditItemName('mystery')).toEqual({ type: null, name: 'Mystery' });
    expect(humanize('awaiting_clinic')).toBe('Awaiting clinic');
  });
  it('splits a before/after summary', () => {
    expect(splitDiff('Price: $320 → $250 (lower face)')).toEqual({ label: 'Price', before: '$320', after: '$250 (lower face)' });
    expect(splitDiff('New treatment')).toBeNull();
  });
  it('shows audit values in human form, never raw keys or cents (NG-ST-14)', () => {
    expect(fieldLabel('priceCents')).toBe('Price');
    expect(fieldLabel('draft.durationMin')).toBe('Duration');
    expect(fieldValue('priceCents', '90000')).toBe('$900');
    expect(fieldValue('draft.price', JSON.stringify({ kind: 'from', amount: 320 }))).toBe('From $320');
    expect(fieldValue('discount', JSON.stringify({ type: 'percent', value: 15 }))).toBe('15% off');
    expect(fieldValue('visible', 'true')).toBe('On');
    expect(fieldValue('terms', null)).toBe('—');
  });
});
