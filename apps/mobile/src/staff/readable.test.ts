import { auditItemName, fieldLabel, fieldValue, groupByMonth, humanize, splitDiff, startMonth } from './readable';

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
  it('groups campaigns by the month they start, not the day (ST-5)', () => {
    expect(startMonth('Oct 20 – Nov 1')).toBe('October');
    expect(startMonth('20 Oct – 1 Nov · Home slot 2')).toBe('October');
    expect(startMonth('Sept 3 – Sept 9')).toBe('September');
    const rows = [{ subtitle: 'Oct 1 – Oct 31' }, { subtitle: 'Oct 20 – Nov 1' }, { subtitle: 'Nov 27 – Dec 1' }, { subtitle: 'Oct 1 – Oct 31' }];
    expect(groupByMonth(rows).map((g) => [g.month, g.rows.length])).toEqual([
      ['October', 2],
      ['November', 1],
      ['October', 1],
    ]);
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
