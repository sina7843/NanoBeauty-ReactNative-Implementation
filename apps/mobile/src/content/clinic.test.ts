import { hoursLabel, isOpenNow, quietHoursLabel } from './clinic';

const hours = {
  weekly: [
    { day: 5, opens: '10:00', closes: '18:00' }, // Friday
  ],
  closures: ['2026-10-15'],
};

describe('isOpenNow (SUP-03)', () => {
  it('uses the clinic time zone, not the device', () => {
    // Fri 16 Oct 2026, 17:30 UTC = 10:30 PDT → open.
    expect(isOpenNow(hours, 'America/Vancouver', Date.parse('2026-10-16T17:30:00Z'))).toBe(true);
    // Fri 16 Oct 2026, 16:30 UTC = 09:30 PDT → not yet.
    expect(isOpenNow(hours, 'America/Vancouver', Date.parse('2026-10-16T16:30:00Z'))).toBe(false);
    // Sat 17 Oct 2026, 00:59 UTC = Fri 17:59 PDT → still open; 01:00 UTC = 18:00 → closed.
    expect(isOpenNow(hours, 'America/Vancouver', Date.parse('2026-10-17T00:59:00Z'))).toBe(true);
    expect(isOpenNow(hours, 'America/Vancouver', Date.parse('2026-10-17T01:00:00Z'))).toBe(false);
  });

  it('respects closures and makes no claim without published hours', () => {
    expect(isOpenNow({ ...hours, closures: ['2026-10-16'] }, 'America/Vancouver', Date.parse('2026-10-16T17:30:00Z'))).toBe(false);
    expect(isOpenNow(null, 'America/Vancouver', Date.now())).toBeNull();
    // NG-BV-11: no published weekly hours claims nothing, even with closures listed.
    expect(isOpenNow({ weekly: [], closures: ['2026-10-16'] }, 'America/Vancouver', Date.parse('2026-10-16T17:30:00Z'))).toBeNull();
  });
});

describe('quietHoursLabel (N-ACC-13)', () => {
  it('builds the ACC-03 caption from the clinic quiet hours and zone', () => {
    expect(quietHoursLabel({ start: '21:00', end: '08:00' }, 'America/Vancouver')).toBe('No messages between 9 pm and 8 am Pacific Time.');
    expect(quietHoursLabel({ start: '22:30', end: '07:00' }, 'America/Vancouver')).toBe('No messages between 10:30 pm and 7 am Pacific Time.');
  });
});

describe('hoursLabel (NANO-17 TRT-05 price=free)', () => {
  it('reads the imported clinic hours as "Mon to Fri 10 am to 6 pm · Sat 9 am to 4 pm" (D-QA-90); Sunday (no hours) is left out', () => {
    const weekly = [...[1, 2, 3, 4, 5].map((day) => ({ day, opens: '10:00', closes: '18:00' })), { day: 6, opens: '09:00', closes: '16:00' }];
    expect(hoursLabel({ weekly, closures: [] })).toBe('Mon to Fri 10 am to 6 pm · Sat 9 am to 4 pm');
    expect(hoursLabel({ weekly, closures: [] }, '–')).toBe('Mon to Fri 10 am–6 pm · Sat 9 am–4 pm');
    expect(hoursLabel({ weekly: [weekly[0]!, weekly[2]!], closures: [] })).toBe('Mon 10 am to 6 pm · Wed 10 am to 6 pm');
    expect(hoursLabel(null)).toBeNull();
  });
});
