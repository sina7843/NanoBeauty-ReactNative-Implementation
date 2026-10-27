import { priceSchema } from '@nano/contracts';
import { priceLabel } from '../booking/summary';
import { clinicDateTime, money } from '../i18n/format';

/** Plain-language helpers for server values shown to staff (never raw keys or IDs). */
export const humanize = (v: string) => {
  const s = v.replace(/[_-]+/g, ' ').trim();
  return s ? s[0]!.toUpperCase() + s.slice(1) : s;
};

/** A draft field value as text for "Copy my edits" (EditConflict): empty is "—", lists are comma-separated. */
export function readableValue(v: unknown): string {
  if (v == null || v === '') return '—';
  if (typeof v === 'string') return v;
  if (Array.isArray(v)) return v.map(readableValue).join(', ');
  return typeof v === 'object' ? JSON.stringify(v) : String(v);
}

const TYPE_LABEL: Record<string, string> = {
  service: 'Treatment',
  package: 'Package',
  campaign: 'Campaign',
  promo: 'Promo code',
  professional: 'Team profile',
  policy: 'Policy',
  article: 'Support text',
  category: 'Category',
  media: 'Photo',
  settings: 'Settings',
  import: 'Import',
  push: 'Push message',
  team: 'Team',
};

/** `service:svc_new_service_3e48` becomes "Treatment · New service" (ST-24). Unknown shapes are humanized, not hidden. */
export function auditItemName(item: string): { type: string | null; name: string } {
  const i = item.indexOf(':');
  if (i < 0) return { type: null, name: humanize(item) };
  const kind = item.slice(0, i);
  let id = item.slice(i + 1);
  if (kind !== 'promo') id = id.replace(/^[a-z]{2,4}_/, '').replace(/_[0-9a-f]{4,8}$/, '');
  return { type: TYPE_LABEL[kind] ?? humanize(kind), name: kind === 'promo' ? id : humanize(id) };
}

/** One "Label: old → new" summary line split for a before/after view (STF-09); null when it isn't in that shape. */
const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
/**
 * STF-31 weekly hours as the board's rows (NG-DS-18): consecutive days with the same times share one row, Monday
 * first: "Mon–Fri · 10:00–19:00", "Saturday · 10:00–17:00", "Sunday · Closed". `days` lists the days in the row.
 */
export function groupWeekly(weekly: { day: number; opens: string; closes: string }[]): { title: string; value: string | null; days: number[] }[] {
  const order = [1, 2, 3, 4, 5, 6, 0];
  const timeOf = (d: number) => {
    const w = weekly.find((x) => x.day === d);
    return w ? `${w.opens}–${w.closes}` : null;
  };
  const out: { value: string | null; days: number[] }[] = [];
  for (const d of order) {
    const v = timeOf(d);
    const last = out.at(-1);
    if (last && last.value === v) last.days.push(d);
    else out.push({ value: v, days: [d] });
  }
  return out.map((g) => ({ ...g, title: g.days.length === 1 ? DAY_LONG[g.days[0]!]! : `${DAY_SHORT[g.days[0]!]}–${DAY_SHORT[g.days.at(-1)!]}` }));
}

/** Closure dates ("2026-12-24") as runs of consecutive days: [{ start, end }] (STF-31 DateTimeRange blocks). */
export function closureRanges(dates: string[]): { start: string; end: string }[] {
  const next = (d: string) => new Date(Date.parse(`${d}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
  const out: { start: string; end: string }[] = [];
  for (const d of [...new Set(dates)].sort()) {
    const last = out.at(-1);
    if (last && next(last.end) === d) last.end = d;
    else out.push({ start: d, end: d });
  }
  return out;
}

/** Back to the closure list the server stores: every day from start to end (whole days). Bad or reversed ranges give []. */
export function expandRange(r: { start: string; end: string }): string[] {
  const ok = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(`${d}T12:00:00Z`));
  if (!ok(r.start) || !ok(r.end) || r.end < r.start) return [];
  const out: string[] = [];
  for (let t = Date.parse(`${r.start}T12:00:00Z`); out.length < 60; t += 86_400_000) {
    const d = new Date(t).toISOString().slice(0, 10);
    out.push(d);
    if (d === r.end) break;
  }
  return out;
}

export function splitDiff(summary: string): { label: string; before: string; after: string } | null {
  const m = /^([^:]+):\s*(.+?)\s*→\s*(.+)$/.exec(summary);
  return m ? { label: m[1]!.trim(), before: m[2]!.trim(), after: m[3]!.trim() } : null;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** Full month name of the first month word in "Oct 20 – Nov 1" or "20 Oct – 1 Nov" ("Sept" too); null if none. */
export function startMonth(subtitle: string | null): string | null {
  const word = (subtitle?.split('–')[0] ?? '').match(/[A-Za-z]{3,}/)?.[0]?.slice(0, 3).toLowerCase();
  return MONTHS.find((m) => m.slice(0, 3).toLowerCase() === word) ?? null;
}

/**
 * STF-05 calendar (ST-5): rows (already in start-date order from the server) grouped by the month they start. Only
 * consecutive rows share a group, so October 2026 and October 2027 stay apart.
 * ponytail: the row has no start year, so headers are month names only; add `startsAt` to EntityRow if years are needed.
 */
export function groupByMonth<R extends { subtitle: string | null }>(rows: R[]): { month: string; rows: R[] }[] {
  const out: { month: string; rows: R[] }[] = [];
  for (const r of rows) {
    const month = startMonth(r.subtitle) ?? '—';
    const last = out[out.length - 1];
    if (last && last.month === month) last.rows.push(r);
    else out.push({ month, rows: [r] });
  }
  return out;
}

const FIELD_LABEL: Record<string, string> = {
  priceCents: 'Price',
  regularCents: 'Regular value',
  price: 'Price',
  durationMin: 'Duration',
  durationLabel: 'Duration shown',
  state: 'Status',
  name: 'Name',
  title: 'Title',
  sessions: 'Sessions',
  validityMonths: 'Valid for',
  terms: 'Terms',
  startsAt: 'Starts',
  endsAt: 'Ends',
  visibility: 'Visibility',
  photo: 'Photo',
  discount: 'Discount',
  eligible: 'Eligible items',
  categoryId: 'Category',
  professionals: 'Professionals',
  consent: 'Photo consent',
  visible: 'Shown in the app',
  sections: 'Wording',
  offers: 'Home offers',
  paused: 'Paused',
};

/** "priceCents" / "draft.priceCents" → "Price" for an audit line (NG-ST-14). */
export function fieldLabel(field: string): string {
  const key = field.replace(/^draft\./, '');
  return FIELD_LABEL[key] ?? humanize(key.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase());
}

/** A stored audit value in human form: cents as money, price objects as "From $320", ISO as clinic time (NG-ST-14). */
export function fieldValue(field: string, raw: string | null, tz = 'America/Vancouver'): string {
  if (raw === null || raw === '') return '—';
  const key = field.replace(/^draft\./, '');
  if (/Cents$/.test(key) && /^-?\d+$/.test(raw)) return money(Number(raw) / 100);
  if (key === 'durationMin' && /^\d+$/.test(raw)) return `${raw} min`;
  if (key === 'validityMonths' && /^\d+$/.test(raw)) return `${raw} months`;
  if (raw === 'true' || raw === 'false') return raw === 'true' ? 'On' : 'Off';
  if (/^\d{4}-\d{2}-\d{2}T/.test(raw) && !Number.isNaN(Date.parse(raw))) return clinicDateTime(raw, tz);
  if (raw.startsWith('{') || raw.startsWith('[')) {
    try {
      const v: unknown = JSON.parse(raw);
      const price = priceSchema.safeParse(v);
      if (price.success) return priceLabel(price.data, null);
      if (Array.isArray(v)) return v.map((x) => (typeof x === 'string' ? x : typeof x === 'object' && x && 'title' in x ? String((x as { title: unknown }).title) : readableValue(x))).join(', ');
      if (v && typeof v === 'object' && 'type' in v && 'value' in v) {
        const d = v as { type: string; value: number };
        return d.type === 'percent' ? `${d.value}% off` : `${money(d.value / 100)} off`;
      }
    } catch {
      // Not JSON after all: show it as stored.
    }
  }
  return humanize(raw);
}
