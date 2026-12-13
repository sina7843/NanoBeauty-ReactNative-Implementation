import { HOME_LOCKED_SECTIONS, HOME_SECTION_KEYS, type HomeSectionKey } from '@nano/contracts';
import type { Queryable } from '../db';

// NANO-17 Home layout rules (HOME-SPEC §4, §5), shared by the customer Home and STF-34.

export type HomeSection = { key: HomeSectionKey; on: boolean };
export type HomeHeroBlock = { eyebrow?: string; title: string; subtitle: string; photo: string | null; alt: string };
/** `content_blocks.home_layout`, written by the clinic import and by an STF-34 publish. */
export type HomeLayoutBlock = { sections?: HomeSection[]; featured?: string[]; featuredPackages?: string[]; concerns?: string[]; note?: string };

/**
 * The 11 sections in their fixed order: a key not given keeps `on`, the locked keys are always on, `results` is off
 * while no before/after pair has consent, and `rating` follows the settings rating line when given (one source).
 */
export function normalizeSections(list: readonly { key: string; on: boolean }[] | undefined, opts: { resultsConsent: boolean; rating?: boolean }): HomeSection[] {
  return HOME_SECTION_KEYS.map((key) => {
    let on = list?.find((s) => s.key === key)?.on ?? true;
    if (key === 'rating' && opts.rating !== undefined) on = opts.rating;
    if (HOME_LOCKED_SECTIONS.includes(key)) on = true;
    if (key === 'results' && !opts.resultsConsent) on = false;
    return { key, on };
  });
}

/** At least one pair has written consent on file (STF-48). */
export async function hasResultsConsent(db: Queryable): Promise<boolean> {
  const [r] = await db.query<{ yes: boolean }>('SELECT EXISTS (SELECT 1 FROM results WHERE consent_confirmed) AS yes');
  return !!r?.yes;
}

export async function homeBlocks(db: Queryable): Promise<{ home: { hero?: HomeHeroBlock; intro?: { title: string; text: string }; pillars?: { icon: string; title: string; text: string }[]; sample?: boolean } | null; layout: HomeLayoutBlock }> {
  const rows = await db.query<{ id: string; value: Record<string, unknown> }>(`SELECT id, value FROM content_blocks WHERE id IN ('home', 'home_layout')`);
  return {
    home: (rows.find((r) => r.id === 'home')?.value ?? null) as never,
    layout: (rows.find((r) => r.id === 'home_layout')?.value ?? {}) as HomeLayoutBlock,
  };
}

/** What Home shows now: the stored layout after the section rules, and the hero. */
export async function liveLayout(db: Queryable) {
  const [{ home, layout }, consent, [s]] = await Promise.all([
    homeBlocks(db),
    hasResultsConsent(db),
    db.query<{ settings: { ratingLine: { on: boolean } } }>('SELECT settings FROM app_settings WHERE id = 1'),
  ]);
  return {
    sections: normalizeSections(layout.sections, { resultsConsent: consent, rating: s!.settings.ratingLine.on }),
    featured: layout.featured ?? [],
    featuredPackages: layout.featuredPackages ?? [],
    /** null = never set (a database before the clinic import): Home falls back to the concerns' `home_rank`. */
    concerns: layout.concerns ?? null,
    hero: home?.hero ?? { title: '', subtitle: '', photo: null, alt: '' },
    resultsConsent: consent,
    layout,
  };
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
/** "18:00" → "6 pm", "09:30" → "9:30 am" (house style, as the app's `hhmm`). */
const clock = (v: string) => {
  const [h = 0, m = 0] = v.split(':').map(Number);
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h >= 12 ? 'pm' : 'am'}`;
};
/**
 * HOM-01 Find us: "Mon to Fri · 10 am to 6 pm", one line per run of consecutive days with the same hours (Monday
 * first). A day the clinic didn't publish is left out.
 */
export function hoursLines(weekly: readonly { day: number; opens: string; closes: string }[]): string[] {
  const sorted = [...weekly].sort((a, b) => ((a.day + 6) % 7) - ((b.day + 6) % 7));
  const runs: { from: number; to: number; time: string }[] = [];
  for (const h of sorted) {
    const time = `${clock(h.opens)} to ${clock(h.closes)}`;
    const last = runs.at(-1);
    if (last && last.time === time && (last.to + 1) % 7 === h.day) last.to = h.day;
    else runs.push({ from: h.day, to: h.day, time });
  }
  return runs.map((r) => `${DAY_NAMES[r.from]}${r.to !== r.from ? ` to ${DAY_NAMES[r.to]}` : ''} · ${r.time}`);
}
