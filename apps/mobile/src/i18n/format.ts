import { locale, t } from './index';

// Currency, date and time go through Intl — never string concatenation (NFR 13).
const CAD = new Intl.NumberFormat(locale, { style: 'currency', currency: 'CAD' });

const WHOLE = new Intl.NumberFormat(locale, { style: 'currency', currency: 'CAD', minimumFractionDigits: 0, maximumFractionDigits: 0 });

/** D-QA-11: "$1,250", "$95"; cents only when the amount has some: "$49.50". */
export function money(amount: number): string {
  const whole = Number.isInteger(Math.round(amount * 100) / 100);
  return (whole ? WHOLE : CAD).format(amount).replace(/^CA\$/, '$');
}

/** R5-X-1 per-unit price, "From $50 per area": the stored unit already reads "per area"; a bare unit gets "per ". */
export function perUnitPrice(amount: number, unit: string | undefined): string {
  const u = unit?.trim();
  const from = `${t('price.from')} ${money(amount)}`;
  return u ? `${from} ${/^per\s/i.test(u) ? u : `per ${u}`}` : from;
}

/**
 * Always two decimals ("$50.00"): only where the board shows cents for money that moves — Pay buttons, order totals,
 * receipts and ledger lines (PAY-01/02/03/05/09, WAL-06, WAL-10; D-QA-11 exception, D-N13-12).
 */
export function moneyExact(amount: number): string {
  return CAD.format(amount).replace(/^CA\$/, '$');
}

/** S5: a receipt number reads "#R-10482" (as in NTF-05 and the manifest); other references (NB-, DEP-, RED-) stay as they are. */
export const receiptRef = (ref: string): string => (/^R-/.test(ref) ? `#${ref}` : ref);

/** A professional's known name: "Nazanin (Naz)" → "Naz", "Maria Lopez" → "Maria" (TRT-03 chips, TRT-05, TRT-06; N-TRT-3). */
export const knownName = (name: string): string => /\(([^)]+)\)/.exec(name)?.[1]?.trim() || name.trim().split(/\s+/)[0] || name;

const TZ_LABEL: Record<string, string> = { 'America/Vancouver': 'PT' };

/** Clinic-local time in house style, minutes always shown: "11:00 am", "2:30 pm" (VIS-01, OFR-01, WAL-04; NG-WP-11). */
export function clinicTime(iso: string, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('hour')}:${get('minute')} ${get('dayPeriod').toLowerCase()}`;
}

/** ENT-03 "about 11 pm PT": on the hour without ":00", otherwise "11:30 pm" (R4-ENT-1). */
export function clinicHour(iso: string, timeZone: string): string {
  return clinicTime(iso, timeZone).replace(/:00 /, ' ');
}

/** "Wed 24 Dec, 9:00 am PT": gift send times (WAL-04 Sends, WAL-09 Send on, WAL-10, WAL-01; NG-WP-11). */
export function clinicDayTime(iso: string, timeZone: string, now: number = Date.now()): string {
  return `${clinicDay(iso, timeZone, now)}, ${clinicTime(iso, timeZone)} ${timeZoneLabel(timeZone)}`;
}

function dateParts(iso: string, timeZone: string, options: Intl.DateTimeFormatOptions) {
  const parts = new Intl.DateTimeFormat('en-US', { ...options, timeZone }).formatToParts(new Date(iso));
  return (type: string) => parts.find((p) => p.type === type)?.value ?? '';
}

/** "Thu 16 Oct" (+ " 2027" outside the current year): visit dates, with the weekday (BV-3). */
export function clinicDay(iso: string, timeZone: string, now: number = Date.now()): string {
  const get = dateParts(iso, timeZone, { weekday: 'short', day: 'numeric', month: 'short' });
  return `${get('weekday')} ${get('day')} ${get('month')}${yearSuffix(iso, timeZone, now)}`;
}

/** "28 Feb 2027": always with the year (receipts, expiries, history). */
export function clinicDateLong(iso: string, timeZone: string): string {
  const get = dateParts(iso, timeZone, { day: 'numeric', month: 'short', year: 'numeric' });
  return `${get('day')} ${get('month')} ${get('year')}`;
}

/** "31 Oct", or "31 Oct 2027" when the date is outside the current year in the clinic's zone. */
export function clinicDate(iso: string, timeZone: string, now: number = Date.now()): string {
  const get = dateParts(iso, timeZone, { day: 'numeric', month: 'short' });
  return `${get('day')} ${get('month')}${yearSuffix(iso, timeZone, now)}`;
}

function yearSuffix(iso: string, timeZone: string, now: number): string {
  const year = dateParts(iso, timeZone, { year: 'numeric' })('year');
  const current = dateParts(new Date(now).toISOString(), timeZone, { year: 'numeric' })('year');
  return year === current ? '' : ` ${year}`;
}

/** "today, 9:41 am" / "16 Oct, 9:41 am": when an offline copy was saved (HOM-02, WAL-01 offline). */
export function savedAtLabel(iso: string, timeZone: string, now: number = Date.now()): string {
  const day = clinicDate(iso, timeZone, now) === clinicDate(new Date(now).toISOString(), timeZone, now) ? t('home.today') : clinicDate(iso, timeZone, now);
  return `${day}, ${clinicTime(iso, timeZone)}`;
}

/** "31 Oct, 11:59 pm PT" — expiries are always absolute with timezone (README content rules). `withYear` for receipts ("12 Oct 2026, 10:14 am PT"). */
export function clinicDateTime(iso: string, timeZone: string, withYear = false): string {
  return `${withYear ? clinicDateLong(iso, timeZone) : clinicDate(iso, timeZone)}, ${clinicTime(iso, timeZone)} ${timeZoneLabel(timeZone)}`;
}

/** "1 Oct at 9:00 am PT": OFR-01 upcoming "buy from …" (NG-FE-other d). */
export function clinicDateAtTime(iso: string, timeZone: string, now: number = Date.now()): string {
  return `${clinicDate(iso, timeZone, now)} at ${clinicTime(iso, timeZone)} ${timeZoneLabel(timeZone)}`;
}

/** QueueItem "since": "12 min", "1 h", "3 d" (at least 1 min) between `iso` and `now`. */
export function sinceLabel(iso: string, now: number = Date.now()): string {
  const min = Math.max(1, Math.floor((now - Date.parse(iso)) / 60_000));
  if (min < 60) return t('time.min', { n: min });
  if (min < 24 * 60) return t('time.h', { n: Math.floor(min / 60) });
  return t('time.d', { n: Math.floor(min / (24 * 60)) });
}

/** STF-01 / STF-43 e-Transfer age: "25 min", "3 h", "27 h" (hours, never rounded up to days, as on the boards). */
export function ageLabel(iso: string, now: number = Date.now()): string {
  const min = Math.max(1, Math.floor((now - Date.parse(iso)) / 60_000));
  return min < 60 ? t('time.min', { n: min }) : t('time.h', { n: Math.floor(min / 60) });
}

/** EditConflict "when": "just now", "12 min ago", "3 h ago", else "on 12 Oct" in the clinic's zone. */
export function savedWhen(iso: string, timeZone: string, now: number = Date.now()): string {
  const ms = now - Date.parse(iso);
  if (ms < 60_000) return t('time.justNow');
  if (ms < 24 * 3_600_000) return t('time.ago', { since: sinceLabel(iso, now) });
  return t('time.on', { date: clinicDate(iso, timeZone, now) });
}

/** ACC-04 message time: "12 min ago" / "2 h ago" the same clinic day, "yesterday", else "2 Oct" (NG-WP-other j). */
export function messageWhen(iso: string, timeZone: string, now: number = Date.now()): string {
  const day = (ms: number) => clinicDate(new Date(ms).toISOString(), timeZone, now);
  if (day(Date.parse(iso)) === day(now)) return t('time.ago', { since: sinceLabel(iso, now) });
  if (day(Date.parse(iso)) === day(now - 24 * 3_600_000)) return t('time.yesterday');
  return clinicDate(iso, timeZone, now);
}

/** "Wed 15 Oct, 2:30 pm" (ACC-05 caption, no zone; NG-WP-other i). */
export function clinicDayTimeShort(iso: string, timeZone: string, now: number = Date.now()): string {
  return `${clinicDay(iso, timeZone, now)}, ${clinicTime(iso, timeZone)}`;
}

/** "25 Sep 2026" for a calendar date (YYYY-MM-DD) such as a policy update. */
export function calendarDate(ymd: string): string {
  const parts = new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).formatToParts(new Date(ymd + 'T12:00:00Z'));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return get('day') + ' ' + get('month') + ' ' + get('year');
}

/** "PT" for the clinic's zone; otherwise the platform's short name. */
export function timeZoneLabel(timeZone: string): string {
  if (TZ_LABEL[timeZone]) return TZ_LABEL[timeZone];
  const name = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'short' })
    .formatToParts(new Date())
    .find((p) => p.type === 'timeZoneName')?.value;
  return name ?? timeZone;
}

/** ACC-03 reminder detail from settings.reminderHours: [48, 3] → "48 hours and 3 hours before, by push and text". */
export function reminderTimingLabel(hours: number[]): string {
  const parts = [...hours].sort((a, b) => b - a).map((h) => `${h} ${h === 1 ? 'hour' : 'hours'}`);
  const list = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : (parts[0] ?? '');
  return t('ntf.remindersSubHours', { hours: list });
}
