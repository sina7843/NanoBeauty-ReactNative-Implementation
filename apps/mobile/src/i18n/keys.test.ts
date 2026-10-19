import { t } from '.';
import { enCustomer } from './en';
import { enOps } from './en.ops';

describe('copy', () => {
  it('staff and customer copy never share a key (NG-ST-2)', () => {
    expect(Object.keys(enOps).filter((k) => k in enCustomer)).toEqual([]);
  });

  it('picks the singular for a count of 1 (N-STF-16)', () => {
    expect(t('svc.missingTitle', { count: 1 })).toBe('1 thing missing');
    expect(t('svc.missingTitle', { count: 2 })).toBe('2 things missing');
    expect(t('today.appointments', { count: 1 })).toBe('Today · 1 appointment');
    expect(t('req.pastVisits', { count: 0 })).toBe('0 past visits');
  });
});
