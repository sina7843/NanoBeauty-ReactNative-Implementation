import type { InboxItem } from '@nano/contracts';
import type { IconName } from '../components';

/**
 * ACC-04 row icon (R5-ICN-1): by message type (the notification template) first, as on the board: visit reminder
 * calendar-check, booking confirmed check-circle, receipts receipt, gifts gift. Other messages (and older servers that
 * send no `template`) fall back to where the message leads, e.g. offers → ticket.
 */
const BY_TEMPLATE: Record<string, IconName> = {
  'NTF-02.reminder': 'calendar-check',
  'NTF-01.booking_confirmed': 'check-circle',
  payment_receipt: 'receipt',
  gift_scheduled: 'gift',
  gift_sent: 'gift',
  gift_claimed: 'gift',
  gift_voided: 'gift',
};

const BY_HREF: [string, IconName][] = [
  ['/visits', 'calendar-check'],
  ['/care', 'calendar-check'],
  ['/offers', 'ticket'],
  ['/pay/receipt', 'receipt'],
  ['/wallet/history', 'receipt'],
  ['/wallet/gift-cards', 'gift'],
  ['/wallet/claim', 'gift'],
  ['/wallet', 'wallet'],
  ['/account/data-request', 'shield-check'],
  ['/account/inbox', 'chat-circle-text'],
  ['/support', 'chat-circle-text'],
];

export function inboxIcon(href: string | null, template?: string | null): IconName {
  return (
    (template ? BY_TEMPLATE[template] : undefined) ??
    BY_HREF.find(([prefix]) => href === prefix || href?.startsWith(`${prefix}/`) || href?.startsWith(`${prefix}?`))?.[1] ??
    'envelope-simple'
  );
}

/**
 * ACC-04 row tap (R5-ACC-1): a message opens its destination directly (offer → OFR-01, receipt → PAY-09, booking →
 * VIS-02, gift → WAL-04). A visit reminder, a message without a destination and one that links to itself open ACC-05
 * (`null`).
 */
export function inboxRowHref(m: Pick<InboxItem, 'id' | 'href' | 'template'>): string | null {
  if (!m.href || m.template === 'NTF-02.reminder' || m.href === `/account/inbox/${m.id}`) return null;
  return m.href;
}

/** First sentence of the body, the row's summary line ("12D HIFU, Thu 16 Oct, 2:30 pm"). */
export function inboxSummary(m: Pick<InboxItem, 'body'>): string {
  return m.body.split(/\.\s/)[0]!.replace(/\.$/, '').trim();
}
