/** STF-37 report periods in the clinic's time zone (NG-ST-24 g): This month, Last month, Year. */
export type ReportPeriod = 'this_month' | 'last_month' | 'year';

/** How far the clinic's wall clock is ahead of UTC at `ms` (negative west of Greenwich). */
function offsetMs(ms: number, tz: string): number {
  const p = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date(ms));
  const g = (k: string) => Number(p.find((x) => x.type === k)?.value ?? 0);
  return Date.UTC(g('year'), g('month') - 1, g('day'), g('hour'), g('minute'), g('second')) - Math.floor(ms / 1000) * 1000;
}

/** The instant the clinic's calendar month (`month` 0-based, may be < 0 or > 11) starts. */
export function monthStart(year: number, month: number, tz: string): number {
  const guess = Date.UTC(year, month, 1);
  // Twice: the offset at the guess can differ from the offset at the true midnight across a DST change.
  const first = guess - offsetMs(guess, tz);
  return guess - offsetMs(first, tz);
}

/** The clinic's current year and 0-based month. */
export function clinicMonth(now: number, tz: string): { year: number; month: number } {
  const p = new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: 'numeric' }).formatToParts(new Date(now));
  return { year: Number(p.find((x) => x.type === 'year')!.value), month: Number(p.find((x) => x.type === 'month')!.value) - 1 };
}

/**
 * [from, to) for the period, the same-length period before it (for "+12%"), and six buckets ending with it (the
 * StatTile bars): months for the month periods, years for Year.
 */
export function periodRange(period: ReportPeriod, now: number, tz: string) {
  const { year, month } = clinicMonth(now, tz);
  if (period === 'year') {
    const from = monthStart(year, 0, tz);
    return { from, to: now, prev: { from: monthStart(year - 1, 0, tz), to: monthStart(year - 1, month, tz) + (now - monthStart(year, month, tz)) }, buckets: [5, 4, 3, 2, 1, 0].map((k) => ({ from: monthStart(year - k, 0, tz), to: k === 0 ? now : monthStart(year - k + 1, 0, tz) })) };
  }
  const m = period === 'this_month' ? month : month - 1;
  const from = monthStart(year, m, tz);
  const to = period === 'this_month' ? now : monthStart(year, month, tz);
  return {
    from,
    to,
    prev: { from: monthStart(year, m - 1, tz), to: period === 'this_month' ? monthStart(year, m - 1, tz) + (now - from) : from },
    buckets: [5, 4, 3, 2, 1, 0].map((k) => ({ from: monthStart(year, m - k, tz), to: k === 0 ? to : monthStart(year, m - k + 1, tz) })),
  };
}
