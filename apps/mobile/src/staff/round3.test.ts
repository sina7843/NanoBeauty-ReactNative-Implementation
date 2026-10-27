import type { Features, Instrument, Settings } from '@nano/contracts';
import { changeOf } from '../app/staff/reports';
import { savingShown } from '../app/staff/packages/[id]';
import { kindOf } from '../app/staff/promo-codes/[id]';
import { changedKeys } from '../app/staff/settings/rules';
import { serviceAffects } from '../app/staff/services/index';
import { fieldGap, missingSentence } from './EditorChrome';
import { draftAsOffer, homeSlot } from './previewDraft';
import { valueRow } from './ValueFinder';

jest.mock('expo-router', () => ({ router: { replace: jest.fn(), push: jest.fn(), setParams: jest.fn() }, useRouter: () => ({ push: jest.fn() }), useLocalSearchParams: () => ({}) }));

describe('NANO-13 phase 4 staff helpers', () => {
  it('turns the server’s blocker lines into one sentence (N-STF-6)', () => {
    expect(missingSentence(['Add a duration', 'Add alt text and confirm rights for the photo'])).toBe('Add a duration and add alt text and confirm rights for the photo before you publish.');
    expect(missingSentence(['Add a duration'])).toBe('Add a duration before you publish.');
  });

  it('marks the field a blocker is about', () => {
    const editor = { service: { missing: ['Add a duration'], missingFields: ['durationMin'], highRiskChanges: [], state: 'draft' } };
    expect(fieldGap(editor, 'durationMin')).toBe('Required');
    expect(fieldGap(editor, 'photo')).toBeUndefined();
  });

  it('shows the package saving, or an error when the price isn’t lower (NG-ST-17)', () => {
    expect(savingShown(120000, 140000)).toEqual({ text: '$200 (14%)', ok: true });
    expect(savingShown(150000, 140000)).toEqual({ text: '', ok: false });
    expect(savingShown(120000, null)).toBeNull();
  });

  it('files a promo target under its picker tab (NG-ST-19)', () => {
    expect(kindOf('category:facials')).toBe('category');
    expect(kindOf('package:any')).toBe('package');
    expect(kindOf('gift:any')).toBe('gift');
    expect(kindOf('visit:first')).toBe('all');
  });

  it('counts unsaved rule changes (N-SEL-12)', () => {
    const live = { settings: { freeChangeHours: 48, deposit: null } as unknown as Settings, features: { legacyMembership: false } as Features };
    const form = { settings: { freeChangeHours: 24, deposit: null } as unknown as Settings, features: { legacyMembership: true } as Features };
    expect(changedKeys(live, form)).toEqual(['freeChangeHours', 'features']);
    // R4-SEL-8: each payment method counts on its own.
    const methods = (applePay: boolean) => ({ card: true, applePay, googlePay: false, klarna: false, affirm: false });
    const a = { settings: { paymentMethods: methods(false) } as unknown as Settings, features: { legacyMembership: false } as Features };
    const b = { settings: { paymentMethods: methods(true) } as unknown as Settings, features: { legacyMembership: false } as Features };
    expect(changedKeys(a, b)).toEqual(['paymentMethods.applePay']);
  });

  it('lists what archiving a treatment affects (NG-ST-24 h)', () => {
    expect(serviceAffects('archive', { bookedVisits: 2 })).toEqual(['2 booked visits keep it', 'Old links show “no longer offered”', 'Packages that include it stay usable']);
    expect(serviceAffects('restore', {})).toEqual(['Comes back as a draft, not live']);
  });

  it('reports the change against the period before (STF-37)', () => {
    expect(changeOf({ value: 12, previous: 10 })).toEqual({ change: '+20%', trend: 'up' });
    expect(changeOf({ value: 8, previous: 10 })).toEqual({ change: '−20%', trend: 'down' });
    expect(changeOf({ value: 3, previous: 0 })).toEqual({ trend: 'up' });
  });

  it('names the Home slot a campaign would take (NG-ST-22)', () => {
    expect(homeSlot([], 'a')).toBe('Slot 1 of 2');
    expect(homeSlot(['x', 'a'], 'a')).toBe('Slot 2 of 2');
    expect(homeSlot(['x', 'y'], 'a')).toBe('Home already shows two offers');
  });

  it('previews unsaved campaign edits with the state from the dates', () => {
    const now = Date.parse('2026-10-20T17:00:00Z');
    const d = { startsAt: '2026-10-25T07:00:00Z', endsAt: '2026-11-01T07:00:00Z' } as Parameters<typeof draftAsOffer>[1];
    expect(draftAsOffer('cmp_1', d, now).state).toBe('upcoming');
  });

  it('writes value rows the way STF-11 shows them (N-STF-12)', () => {
    const pkg = { kind: 'package', status: 'active', sessions: { total: 4, used: 2, remaining: 2 }, expiresAt: '2027-03-15T07:00:00Z', balanceCents: null } as unknown as Instrument;
    expect(valueRow(pkg, 'America/Vancouver').subtitle).toBe('2 left · expires Mar 2027');
    const credit = { kind: 'credit', status: 'active', sessions: null, balanceCents: 2500 } as unknown as Instrument;
    expect(valueRow(credit, 'America/Vancouver').value).toBe('$25');
  });
});
