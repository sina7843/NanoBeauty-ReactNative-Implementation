import type { CampaignDraft, Offer } from '@nano/contracts';
import { t } from '../i18n';

/**
 * The unsaved form an editor hands to its preview screen (STF-07 shows the edits, not the last saved draft —
 * NG-ST-22). Keyed by `<plural>:<id>`; in memory only, so it never outlives the session.
 */
const drafts = new Map<string, Record<string, unknown>>();
export const setPreviewDraft = (key: string, draft: object) => void drafts.set(key, draft as Record<string, unknown>);
export const previewDraftOf = (key: string) => drafts.get(key) ?? null;

/** The draft as the customer OfferCard sees it, with the state from the dates (STF-07 / TAB-02 preview). */
export function draftAsOffer(id: string, d: CampaignDraft, now: number): Offer {
  const state: Offer['state'] = Date.parse(d.endsAt) <= now ? 'expired' : Date.parse(d.startsAt) > now ? 'upcoming' : 'live';
  return { ...d, id, state, sample: false };
}

/** "Slot 1 of 2" for Show on Home: the slot it holds, else the next free one, else Home is full. */
export function homeSlot(offers: string[], id: string): string {
  const at = offers.indexOf(id);
  if (at >= 0) return t('cmp.slot', { n: at + 1 });
  return offers.length < 2 ? t('cmp.slot', { n: offers.length + 1 }) : t('cmp.homeFull');
}
