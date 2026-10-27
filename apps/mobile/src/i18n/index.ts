import { en } from './en';

// English-only launch (D12); every user-facing string goes through t() so another locale is a new
// file, not a code change (NFR 13). Use Intl for currency/date/plural formatting, never string math.
export type StringKey = keyof typeof en;

export const locale = 'en-CA';

// Hermes (Android/iOS) has no Intl.PluralRules, so the constructor is optional; English is "one" only for exactly 1.
const plural = typeof Intl.PluralRules === 'function' ? new Intl.PluralRules(locale) : { select: (n: number) => (n === 1 ? 'one' : 'other') };

/** `{count}` picks the `.one` variant when the key has one ("1 thing missing", N-STF-16). */
export function t(key: StringKey, params: Record<string, string | number> = {}): string {
  const one = `${key}.one`;
  const k = params.count !== undefined && one in en && plural.select(Number(params.count)) === 'one' ? (one as StringKey) : key;
  return en[k].replace(/\{(\w+)\}/g, (match, name: string) => (name in params ? String(params[name]) : match));
}
