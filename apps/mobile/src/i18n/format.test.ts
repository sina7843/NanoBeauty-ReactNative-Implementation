import { t } from './index';
import { clinicDate, clinicDateAtTime, clinicDateLong, clinicDateTime, clinicDay, clinicDayTime, clinicDayTimeShort, clinicTime, knownName, messageWhen, money, savedAtLabel, moneyExact, timeZoneLabel, clinicHour, reminderTimingLabel } from './format';

describe('formatting', () => {
  it('formats CAD without cents for whole dollars (D-QA-11)', () => {
    expect(money(1250)).toBe('$1,250');
    expect(money(50)).toBe('$50');
    expect(money(49.5)).toBe('$49.50');
    expect(money(0.1 + 0.2)).toBe('$0.30');
    expect(moneyExact(50)).toBe('$50.00');
  });

  it('formats clinic-local times in house style', () => {
    // NG-WP-11: minutes are always shown ("11:00 pm", "9:00 am"), as on VIS-01, OFR-01 and WAL-04.
    expect(clinicTime('2026-10-07T06:00:00Z', 'America/Vancouver')).toBe('11:00 pm');
    // R4-ENT-1: ENT-03 "about 11 pm PT" on the hour, "11:30 pm" otherwise.
    expect(clinicHour('2026-10-21T06:00:00Z', 'America/Vancouver')).toBe('11 pm');
    expect(clinicHour('2026-10-21T06:30:00Z', 'America/Vancouver')).toBe('11:30 pm');
    expect(clinicTime('2026-07-24T16:00:00Z', 'America/Vancouver')).toBe('9:00 am');
    expect(clinicTime('2026-10-16T21:30:00Z', 'America/Vancouver')).toBe('2:30 pm');
    expect(timeZoneLabel('America/Vancouver')).toBe('PT');
  });

  it('interpolates strings and leaves unknown placeholders visible', () => {
    expect(t('ent.maintenance.body', { time: '11 pm', zone: 'PT' })).toBe(
      "We're improving the app until about 11 pm PT. Your visits are unaffected. To change one now, call or text the clinic.",
    );
    expect(t('async.reference')).toBe('Reference {reference}');
  });
});

describe('clinic dates (BV-3)', () => {
  const zone = 'America/Vancouver';
  const now = Date.parse('2026-10-11T12:00:00Z');
  it('visit dates carry the weekday', () => {
    expect(clinicDay('2026-10-16T21:30:00Z', zone, now)).toBe('Fri 16 Oct');
    expect(clinicDay('2026-10-16T00:30:00Z', zone, now)).toBe('Thu 15 Oct'); // clinic-local, not UTC
  });
  it('adds the year outside the current year', () => {
    expect(clinicDate('2026-10-31T06:00:00Z', zone, now)).toBe('30 Oct');
    expect(clinicDate('2027-02-28T20:00:00Z', zone, now)).toBe('28 Feb 2027');
    expect(clinicDay('2027-02-28T20:00:00Z', zone, now)).toBe('Sun 28 Feb 2027');
  });
  it('long dates always show the year', () => {
    expect(clinicDateLong('2026-10-12T20:00:00Z', zone)).toBe('12 Oct 2026');
    expect(clinicDateLong('2027-02-28T20:00:00Z', zone)).toBe('28 Feb 2027');
  });
  it('receipts show the year with the time', () => {
    expect(clinicDateTime('2026-10-12T17:14:00Z', zone, true)).toBe('12 Oct 2026, 10:14 am PT');
  });
});

describe('savedAtLabel (HOM-02 / WAL-01 offline, N-PAY-7)', () => {
  it('says "today" for a copy saved today in the clinic zone, else the date (summer instants, D-N13-01)', () => {
    const now = Date.parse('2026-07-14T20:00:00.000Z'); // 1 pm PT
    expect(savedAtLabel('2026-07-14T16:41:00.000Z', 'America/Vancouver', now)).toBe('today, 9:41 am');
    expect(savedAtLabel('2026-07-12T16:41:00.000Z', 'America/Vancouver', now)).toBe('12 Jul, 9:41 am');
  });
});

describe('NANO-13 phase 3b helpers', () => {
  const zone = 'America/Vancouver';
  it('N-TRT-3: the known name is the bracketed one, else the first name', () => {
    expect(knownName('Nazanin (Naz)')).toBe('Naz');
    expect(knownName('Maria Lopez')).toBe('Maria');
    expect(knownName('Anna')).toBe('Anna');
  });

  it('NG-WP-11: gift send times read "Fri 24 Jul, 9:00 am PT" (summer instant, D-QA-13)', () => {
    const now = Date.parse('2026-07-01T12:00:00Z');
    expect(clinicDayTime('2026-07-24T16:00:00Z', zone, now)).toBe('Fri 24 Jul, 9:00 am PT');
    expect(clinicDayTimeShort('2026-07-24T21:30:00Z', zone, now)).toBe('Fri 24 Jul, 2:30 pm');
  });

  it('NG-FE-other d: OFR-01 upcoming reads "1 Aug at 9:00 am PT"', () => {
    expect(clinicDateAtTime('2026-08-01T16:00:00Z', zone, Date.parse('2026-07-01T12:00:00Z'))).toBe('1 Aug at 9:00 am PT');
  });

  it('NG-WP-other j: ACC-04 times are relative the same day, "yesterday", then the date', () => {
    const now = Date.parse('2026-07-14T20:00:00Z'); // 1 pm PT
    expect(messageWhen('2026-07-14T18:00:00Z', zone, now)).toBe('2 h ago');
    expect(messageWhen('2026-07-13T18:00:00Z', zone, now)).toBe('yesterday');
    expect(messageWhen('2026-07-02T18:00:00Z', zone, now)).toBe('2 Jul');
  });
});

test('R5-ACC-3: the ACC-03 reminder detail follows settings.reminderHours', () => {
  expect(reminderTimingLabel([24])).toBe('24 hours before, by push and text');
  expect(reminderTimingLabel([3, 48])).toBe('48 hours and 3 hours before, by push and text');
  expect(reminderTimingLabel([1, 24, 72])).toBe('72 hours, 24 hours and 1 hour before, by push and text');
});
