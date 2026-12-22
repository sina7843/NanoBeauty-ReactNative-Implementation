import type { SettingsBootstrap } from '@nano/contracts';
import { Platform } from 'react-native';
import { t } from '../i18n';
import { timeZoneLabel } from '../i18n/format';

type Hours = NonNullable<SettingsBootstrap['settings']['clinicHours']>;

/** Day-of-week, HH:MM and date in the clinic's own time zone. */
function clinicParts(now: number, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(now));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
  return { day, time: `${get('hour')}:${get('minute')}`, date: `${get('year')}-${get('month')}-${get('day')}` };
}

/** SUP-03 open/closed — `null` when the clinic hasn't published hours (then no claim either way). */
export function isOpenNow(hours: Hours | null, timeZone: string, now: number): boolean | null {
  // NG-BV-11: no published weekly hours → no claim; closures alone don't prove the clinic is closed now.
  if (!hours || hours.weekly.length === 0) return null;
  const { day, time, date } = clinicParts(now, timeZone);
  if (hours.closures.includes(date)) return false;
  return hours.weekly.some((h) => h.day === day && h.opens <= time && time < h.closes);
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
/** "21:00" → "9 pm", "08:30" → "8:30 am" (house style). */
export const hhmm = (v: string) => {
  const [h = 0, m = 0] = v.split(':').map(Number);
  const suffix = h >= 12 ? 'pm' : 'am';
  const hour = h % 12 || 12;
  return m ? `${hour}:${String(m).padStart(2, '0')} ${suffix}` : `${hour} ${suffix}`;
};

const ZONE_NAMES: Record<string, string> = { 'America/Vancouver': 'Pacific Time' };

/** ACC-03: "No messages between 9 pm and 8 am Pacific Time." from the clinic's quiet hours and zone (N-ACC-13). */
export function quietHoursLabel(quiet: { start: string; end: string }, timeZone: string): string {
  return t('ntf.quietHours', { from: hhmm(quiet.start), to: hhmm(quiet.end), zone: ZONE_NAMES[timeZone] ?? timeZoneLabel(timeZone) });
}

/**
 * "Mon to Fri 10 am to 6 pm · Sat 9 am to 4 pm" from the published weekly hours (consecutive days with the same hours read
 * as one range; D-QA-90: "10 am to 6 pm", TRT-05 passes '–' for its board); `null` when none are published.
 */
export function hoursLabel(hours: Hours | null, range = ` ${t('hours.to')} `): string | null {
  if (!hours || hours.weekly.length === 0) return null;
  const sorted = [...hours.weekly].sort((a, b) => ((a.day + 6) % 7) - ((b.day + 6) % 7));
  const groups: { from: number; to: number; time: string }[] = [];
  for (const h of sorted) {
    const time = `${hhmm(h.opens)}${range}${hhmm(h.closes)}`;
    const last = groups.at(-1);
    if (last && last.time === time && (last.to + 1) % 7 === h.day) last.to = h.day;
    else groups.push({ from: h.day, to: h.day, time });
  }
  return groups.map((g) => `${DAY_NAMES[g.from]}${g.to !== g.from ? ` ${t('hours.to')} ${DAY_NAMES[g.to]}` : ''} ${g.time}`).join(' · ');
}

/** Opens the maps app on the clinic: the published directions link, else a search for the verified address. */
export function directionsUrl(clinic: SettingsBootstrap['clinic']): string {
  if (clinic.directionsUrl) return clinic.directionsUrl;
  const q = encodeURIComponent(clinic.address);
  return Platform.OS === 'ios' ? `https://maps.apple.com/?q=${q}` : `geo:0,0?q=${q}`;
}
