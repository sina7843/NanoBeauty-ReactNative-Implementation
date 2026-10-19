import type { LegacyRecord } from '../integrations';

export type FieldVerdict = 'same' | 'different' | 'missing';
export type MatchField = { field: 'phone' | 'name' | 'email' | 'balance'; old: string | null; new: string | null; verdict: FieldVerdict };

const norm = (s: string | null) => (s ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
const verdict = (a: string | null, b: string | null): FieldVerdict => (!a || !b ? 'missing' : norm(a) === norm(b) ? 'same' : 'different');

/**
 * STF-28 per-field comparison of the old app record and the new account (NG-ST-20). The old record was found by
 * the phone number, so Phone is the same by definition. `partial` (a field that differs, balance aside) blocks
 * "Match these accounts" in the app and on the server.
 */
export function compareRecords(
  record: LegacyRecord | null,
  account: { name: string | null; phoneMasked: string; email: string | null },
): { fields: MatchField[]; partial: boolean } {
  if (!record) return { fields: [], partial: false };
  const oldName = `${record.firstName} ${record.lastName}`.trim();
  const balance = record.items.filter((i) => (i.kind === 'credit' || i.kind === 'giftCard') && i.value).map((i) => `${i.title}: ${i.value}`).join(', ') || null;
  const fields: MatchField[] = [
    { field: 'phone', old: account.phoneMasked, new: account.phoneMasked, verdict: 'same' },
    { field: 'name', old: oldName || null, new: account.name, verdict: verdict(oldName || null, account.name) },
    { field: 'email', old: null, new: account.email, verdict: 'missing' },
    // The old balance never moves here; it stays on hold until the clinic transfers it (D-QA, C3).
    { field: 'balance', old: balance, new: null, verdict: balance ? 'missing' : 'same' },
  ];
  return { fields, partial: fields.some((f) => f.verdict === 'different' && f.field !== 'balance') };
}
