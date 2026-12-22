import type { Channel, InboxItem, NtfId } from '@nano/contracts';

// NANO-09 notification templates (spec 3). One registry: inbox wording, push/text/email copy and channels.

/** Text and email links open the app (or the web fallback) at the same path the push opens. */
export const APP_LINK_BASE = 'https://app.nanobeautystar.com';

function parts(date: Date, timeZone: string) {
  return Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true }).formatToParts(date).map((x) => [x.type, x.value]),
  ) as Record<string, string>;
}

/** House date style "Thu 16 Oct, 2:30 pm" in the clinic's time zone (same as the app). */
export function formatWhen(date: Date, timeZone: string): string {
  const p = parts(date, timeZone);
  return `${p.weekday} ${p.day} ${p.month}, ${p.hour}:${p.minute} ${String(p.dayPeriod).toLowerCase()}`;
}

/**
 * NTF-12 / STF-08 change phrase from the high-risk keys, in plain words with the right article:
 * ['price'] → "a price change", ['offerTerms'] → "an offer terms change", ['price','offerTerms'] → "a price and offer terms change".
 */
export function changePhrase(keys: string[], { article = true } = {}): string {
  const WORDS: Record<string, string> = { price: 'price', offerTerms: 'offer terms', policy: 'policy' };
  const w = [...new Set(keys.map((k) => WORDS[k] ?? 'content'))];
  const p = `${w.length > 1 ? `${w.slice(0, -1).join(', ')} and ${w.at(-1)}` : w[0]!} change`;
  return article ? `${/^[aeiou]/i.test(p) ? 'an' : 'a'} ${p}` : p.charAt(0).toUpperCase() + p.slice(1);
}

/** "Wed 24 Dec, 9:00 am PT": gift send times, the same style the app shows (NG-WP-11, owner answer Q-3b-4). */
export function formatWhenZoned(date: Date, timeZone: string): string {
  const zone = timeZone === 'America/Vancouver' ? 'PT' : new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'short' }).formatToParts(date).find((x) => x.type === 'timeZoneName')?.value ?? timeZone;
  return `${formatWhen(date, timeZone)} ${zone}`;
}

/** The pieces the NTF boards use: "Thu 16 Oct, 2:30 pm" (text), "Thu 16 Oct at 2:30 pm" (push), "Thu 16 Oct", "2:30 pm". */
export function visitWhen(date: Date, timeZone: string) {
  const p = parts(date, timeZone);
  const day = `${p.weekday} ${p.day} ${p.month}`;
  const time = `${p.hour}:${p.minute} ${String(p.dayPeriod).toLowerCase()}`;
  return { when: `${day}, ${time}`, whenAt: `${day} at ${time}`, day, time };
}

const ymd = (ms: number, timeZone: string) => new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
/** "today" / "tomorrow" / "on Thu 16 Oct", in the clinic's calendar (NTF-02). */
export function relativeDay(at: number, now: number, timeZone: string): string {
  const days = Math.round((Date.parse(ymd(at, timeZone)) - Date.parse(ymd(now, timeZone))) / 86_400_000);
  return days === 0 ? 'today' : days === 1 ? 'tomorrow' : `on ${visitWhen(new Date(at), timeZone).day}`;
}

/**
 * R4-ACC-1: a reminder stores absolute times; "today" / "tomorrow" are worked out when it is sent (push/text) or was
 * sent (inbox), so a reminder held by quiet hours never says "tomorrow" about today. Old rows keep their stored words.
 */
export function atSendTime(template: string, data: Record<string, string>, now: number): Record<string, string> {
  if (template !== 'NTF-02.reminder' || !data.startsAt || !data.tz) return data;
  const at = Date.parse(data.startsAt);
  const w = visitWhen(new Date(at), data.tz);
  const fe = data.freeEndsAt ? Date.parse(data.freeEndsAt) : 0;
  return {
    ...data,
    when: w.when,
    day: w.day,
    time: w.time,
    rel: relativeDay(at, now, data.tz),
    ...(fe > now ? { freeRel: relativeDay(fe, now, data.tz), freeTime: visitWhen(new Date(fe), data.tz).time } : { freeRel: '', freeTime: '' }),
  };
}

/** "Nazanin (Naz)" → "Naz": the boards use the name clients know (NTF-01 "with Naz"). */
export const knownAs = (name: string | null | undefined) => (name ? (/\(([^)]+)\)\s*$/.exec(name)?.[1] ?? name).trim() : '');

const cap = (s: string) => (s ? s[0]!.toUpperCase() + s.slice(1) : s);
const lcFirst = (s: string) => (s ? s[0]!.toLowerCase() + s.slice(1) : s);
const linkTo = (href: string | null) => `${APP_LINK_BASE}${href ?? ''}`;
const deposit = (d: Record<string, string>) => (d.deposit ? ' Your deposit carries over.' : '');

/** Visit moved (NTF-03): the same sentence whether the clinic moved it or approved the customer's request. */
const moved = (d: Record<string, string>) => `Your visit moved to ${d.whenAt || d.when}.${deposit(d)}`;

/** Inbox wording per customer notification template (ACC-04/05). Unknown templates are not shown. */
export const INBOX: Record<string, (d: Record<string, string>) => Omit<InboxItem, 'id' | 'createdAt' | 'read'>> = {
  visit_request_submitted: (d) => ({
    title: 'Request sent to the clinic',
    body: `Reference ${d.reference}. The clinic will reply by text; your visit stays as it is until they confirm.`,
    href: d.visitId ? `/visits/${d.visitId}` : null,
    hrefLabel: d.visitId ? 'See your visit' : null,
  }),
  // NG-API-2: sent only once a change was actually made; the new time is named only when the server knows it.
  'NTF-03.visit_request_approved': (d) => ({
    title: d.when ? 'Your visit moved' : 'Your change was made',
    body: d.when ? moved(d) : 'Open your visit to see the new time.',
    href: d.visitId ? `/visits/${d.visitId}` : null,
    hrefLabel: d.visitId ? 'See your visit' : null,
  }),
  visit_request_cancel_done: (d) => ({
    // R5-NTF-1: the NTF-04 board wording; the request reference moves to the end.
    title: 'Visit cancelled',
    // ACC-04/05 re-render stored rows: ones queued before R5-NTF-1 have no `service`, so never print "undefined".
    body: `Your ${d.service ? `${d.service} ` : ''}visit is cancelled.${d.depositAmount ? ` Your ${d.depositAmount} deposit follows the clinic’s policy.` : ''} Reference ${d.reference}.`,
    href: d.visitId ? `/visits/${d.visitId}/cancelled` : null,
    hrefLabel: d.visitId ? 'See what happens next' : null,
  }),
  visit_request_declined: (d) => ({
    title: 'The clinic couldn’t make that change',
    body: `Reference ${d.reference}.${d.reason ? ` ${d.reason}` : ''} Your visit stays as it was.`,
    href: d.visitId ? `/visits/${d.visitId}` : null,
    hrefLabel: d.visitId ? 'Need to change it?' : null,
  }),
  visit_request_call_needed: (d) => ({
    title: 'The clinic would like to talk',
    body: `Reference ${d.reference}. They’ll call you, or you can call them.`,
    href: '/support/contact',
    hrefLabel: 'Contact the clinic',
  }),
  payment_receipt: (d) => ({
    title: d.ctx === 'deposit' ? 'Deposit paid' : d.ctx === 'full' || d.ctx === 'financed' ? 'Payment made' : 'Payment received',
    // NTF-05: "Receipt: $50.00 deposit for 12D HIFU. Reference PAY-88213." (the item is a product or person name).
    // NTF-05 ctx=deposit (NANO-16 manifest): "Deposit paid: $50 for 12D HIFU. Next, pick your time in Fresha."
    // NANO-17 full / financed (PAYMENT-RULES §7): the same layout, "payment" where it said "deposit", the value.
    body:
      d.ctx === 'deposit'
        ? `Deposit paid: ${d.amount}${d.item ? ` for ${d.item}` : ''}. Next, pick your time in Fresha.`
        : d.ctx === 'financed'
          ? // NF-85 (D-QA-82): what Klarna / Affirm charged, as on the customer's statement; the fee clause only with a fee.
            `Payment made: ${d.total || d.exact || d.amount}${d.method ? ` with ${d.method}` : ''}${d.fee ? `, including the ${d.fee} fee` : ''}${d.item ? `${d.fee ? ',' : ''} for ${d.item}` : ''}. Next, pick your time in Fresha.`
          : d.ctx === 'full'
          ? `Payment made: ${d.amount}${d.item ? ` for ${d.item}` : ''}. Next, pick your time in Fresha.`
          : `Receipt: ${[d.amount, d.kind, d.item ? `for ${d.item}` : ''].filter(Boolean).join(' ')}${d.amount || d.item ? '. ' : ''}Reference ${d.reference}.`,
    // NTF-05 deposit board: the push opens WAL-14 (the deposit); the email button still opens PAY-09 (CHANNELS).
    ...((d.ctx === 'deposit' || d.ctx === 'full' || d.ctx === 'financed') && d.instrumentId
      ? { href: `/wallet/deposits/${d.instrumentId}`, hrefLabel: d.ctx === 'deposit' ? 'See your deposit' : 'See your payment' }
      : { href: d.orderId ? `/pay/receipt/${d.orderId}` : null, hrefLabel: d.orderId ? 'View receipt' : null }),
  }),
  refund_status: (d) => ({
    title: d.status === 'succeeded' ? 'Refund on its way' : 'Refund didn’t go through',
    body:
      d.status === 'succeeded'
        ? `Your ${d.amount ? `${d.amount} ` : ''}refund is on its way. It can take 5 to 10 business days to show.`
        : `Reference ${d.reference}. The clinic will contact you; nothing has been lost.`,
    href: '/wallet/history',
    hrefLabel: 'See history',
  }),
  gift_scheduled: (d) => ({
    title: 'Gift scheduled',
    body: `Your gift for ${d.name} is scheduled for ${d.when}. We’ll tell you when it’s delivered.`,
    href: d.instrumentId ? `/wallet/gift-cards/${d.instrumentId}` : null,
    hrefLabel: 'See the gift',
  }),
  gift_sent: (d) => ({
    title: `Gift card sent to ${d.name}`,
    body: 'They got a link and a code by text.',
    href: d.instrumentId ? `/wallet/gift-cards/${d.instrumentId}` : null,
    hrefLabel: 'See the gift',
  }),
  gift_claimed: (d) => ({
    title: `${d.name} added your gift card`,
    body: 'It’s now in their Wallet.',
    href: d.instrumentId ? `/wallet/gift-cards/${d.instrumentId}` : null,
    hrefLabel: 'See the gift',
  }),
  // NTF-09 "1 SQT session used today. 1 of 4 left, valid until Mar 2027." (the package's short name, before " · ").
  'NTF-09.package_session_used': (d) => {
    const n = d.sessions || '1';
    const name = (d.label ?? '').split(' · ')[0];
    return {
      title: 'Session used',
      body: `${n}${name ? ` ${name}` : ''} session${n === '1' ? '' : 's'} used today.${d.left ? ` ${d.left} of ${d.total} left${d.until ? `, valid until ${d.until}` : ''}.` : ''}`,
      href: d.instrumentId ? `/wallet/packages/${d.instrumentId}` : null,
      hrefLabel: 'See your package',
    };
  },
  // NTF-09 style for STF-25 kind=deposit (NANO-16 phase 5): the front desk applied the deposit at the visit.
  'NTF-09.deposit_applied': (d) => ({
    title: d.plan === 'full' || d.plan === 'financed' ? 'Payment applied' : 'Deposit applied',
    body: `Your ${d.amount ? `${d.amount} ` : ''}${d.plan === 'full' || d.plan === 'financed' ? 'payment' : 'deposit'}${d.label ? ` for ${d.label}` : ''} was taken off your bill at the visit${d.reference ? ` · ${d.reference}` : ''}.`,
    href: d.instrumentId ? `/wallet/deposits/${d.instrumentId}` : '/wallet',
    hrefLabel: d.plan === 'full' || d.plan === 'financed' ? 'See your payment' : 'See your deposit',
  }),
  // D-QA-81 (NF-54): STF-25 Undo after Apply; the "Payment applied" message it reverses stays in Messages.
  'NTF-09.deposit_undone': (d) => ({
    title: `Payment undone${d.reference ? ` · ${d.reference}` : ''}`,
    body: 'Your Wallet is back to how it was before.',
    href: d.instrumentId ? `/wallet/deposits/${d.instrumentId}` : '/wallet',
    hrefLabel: 'Open Wallet',
  }),
  // NTF-17 (NANO-17, PAYMENT-RULES §3/§7; NTF-13 layout and channels): the bill was less than the prepayment, so the
  // rest went to clinic credit → WAL-01. "$100.00 added to your clinic credit" / "From your 12D HIFU payment. …"
  'NTF-17.credit_from_prepayment': (d) => ({
    title: `${d.amount} added to your clinic credit`,
    body: `From your ${d.label ? `${d.label} ` : ''}${d.plan === 'deposit' ? 'deposit' : 'payment'}. It’s in your Wallet for next time.`,
    href: '/wallet',
    hrefLabel: 'Open Wallet',
  }),
  value_used: (d) => ({
    title: 'Balance used at your visit',
    body: `${d.amount ? `${d.amount} used from ` : ''}${d.label}${d.reference ? ` · ${d.reference}` : ''}.`,
    href: '/wallet',
    hrefLabel: 'Open Wallet',
  }),
  // ACC-05 shows the reply itself; push, text and email only name the topic (NG-WP-4).
  'NTF-10.support_reply': (d) => ({
    title: 'New reply from Nano Beauty',
    body: `Reference ${d.reference}. ${d.message}`,
    href: d.id ? `/account/inbox/${d.id}` : '/account/inbox',
    hrefLabel: 'Read the reply',
  }),
  // The recipient (holder) and, with `name`, the buyer (NG-WP-2): "refunded" only when money is going back.
  gift_voided: (d) =>
    d.name
      ? {
          title: `Your gift card for ${d.name} was cancelled`,
          body: d.refunded ? 'The clinic cancelled it and refunded you. Refunds take 5 to 10 business days.' : 'The clinic cancelled it. Contact them if you have questions.',
          href: d.instrumentId ? `/wallet/gift-cards/${d.instrumentId}` : '/wallet',
          hrefLabel: 'View gift',
        }
      : {
          title: 'A gift card was cancelled',
          body: 'The clinic cancelled this gift card. Contact them if you have questions.',
          href: '/support/contact',
          hrefLabel: 'Contact the clinic',
        },
  // NTF-13 (NANO-16): staff confirmed the e-Transfer (STF-44) → PAY-11 received.
  'NTF-13.etransfer_received': (d) => ({
    title: 'e-Transfer received',
    body: `We’ve received your ${d.amount ? `${d.amount} ` : ''}e-Transfer${d.reference ? ` (${d.reference})` : ''}. You can book your time in Fresha now.`,
    href: '/pay/etransfer/status',
    hrefLabel: 'Book in Fresha',
  }),
  // NTF-14: marked not received (STF-44) or expired after `expireDays` → PAY-11 not received.
  // PAYMENT-RULES §4: from the expiry job (`expired`), Autodeposit may already have the money in the bank, so it says
  // "not matched yet" and tells a customer who sent it to do nothing (nobody pays twice). Staff "Not received" keeps
  // today's text.
  'NTF-14.etransfer_not_received': (d) => ({
    title: d.expired ? 'We haven’t matched your e-Transfer yet' : 'e-Transfer not received',
    body: d.expired
      ? `If you’ve sent ${d.reference || 'it'}, you don’t need to do anything. The clinic checks e-Transfers every day and will confirm it. If you haven’t, pay another way in the app.`
      : `We haven’t received your e-Transfer${d.reference ? ` for ${d.reference}` : ''}. Check your bank app, or pay another way in the app.`,
    href: '/pay/etransfer/status',
    hrefLabel: 'Pay another way',
  }),
  // NTF-15 (D-QA-50, PREPAY 10): one reminder `prepay.remindUnbookedDays` after an unused deposit was paid → WAL-14.
  'NTF-15.deposit_unbooked': (d) => ({
    title: d.plan === 'full' || d.plan === 'financed' ? 'Your payment is waiting' : 'Your deposit is waiting',
    body: `Your ${d.amount ? `${d.amount} ` : ''}${d.plan === 'full' || d.plan === 'financed' ? 'payment' : 'deposit'} is waiting. Pick your time in Fresha whenever you’re ready.`,
    href: d.instrumentId ? `/wallet/deposits/${d.instrumentId}` : '/wallet',
    hrefLabel: 'Book in Fresha',
  }),
  data_request_received: (d) => ({
    title: 'We’re preparing your data',
    body: `Reference ${d.reference}. We’ll email you when it’s ready, usually within 30 days.`,
    href: '/account/data-request',
    hrefLabel: 'See your request',
  }),
};

/** Copy for the NANO-09 triggers (visit seen/changed/cancelled in the Fresha read-back, app reminders). */
Object.assign(INBOX, {
  'NTF-01.booking_confirmed': (d: Record<string, string>) => ({
    title: 'You’re booked',
    body: `You’re booked: ${d.service}, ${d.whenAt || d.when}${d.professional ? ` with ${d.professional}` : ''}. See details and prep in the app.`,
    href: d.visitId ? `/visits/${d.visitId}` : null,
    hrefLabel: 'See your visit',
  }),
  // NTF-02 "Reminder: 12D HIFU tomorrow at 2:30 pm. Free changes end today at 2:30 pm." (older rows: `when` only).
  'NTF-02.reminder': (d: Record<string, string>) => ({
    title: d.rel === 'today' ? 'Your visit is today' : d.rel === 'tomorrow' ? 'Your visit is tomorrow' : 'Visit reminder',
    body: d.rel
      ? `Reminder: ${d.service} ${d.rel} at ${d.time}.${d.freeRel ? ` Free changes end ${d.freeRel} at ${d.freeTime}.` : ''}`
      : `${d.service}, ${d.when}. Need to change it? Open your visit.`,
    href: d.visitId ? `/visits/${d.visitId}` : null,
    hrefLabel: 'See your visit',
  }),
  'NTF-03.visit_changed': (d: Record<string, string>) => ({
    title: 'Your visit moved',
    body: moved(d),
    href: d.visitId ? `/visits/${d.visitId}` : null,
    hrefLabel: 'See your visit',
  }),
  // NTF-04: the deposit outcome is stated only when the server knows it; the Fresha read-back doesn't say (N-ACC-6).
  'NTF-04.visit_cancelled': (d: Record<string, string>) => ({
    title: 'Visit cancelled',
    body: `Your ${d.service} visit is cancelled.${d.depositAmount ? ` Your ${d.depositAmount} deposit follows the clinic’s policy.` : ''}`,
    href: d.visitId ? `/visits/${d.visitId}/cancelled` : null,
    hrefLabel: 'See what happens next',
  }),
});

/** NTF-05 email receipt rows for a Klarna / Affirm payment with a processing fee (PAY-09 ctx=financed). */
const feeRows = (d: Record<string, string>) => (d.fee ? ` Price ${d.price}. Processing fee ${d.fee}. Total paid ${d.total}.` : '');
/** NTF-05 email receipt (NF-84, D-QA-80): the registered name and GST number, worded as PAY-09. Older rows have neither. */
const sellerLine = (d: Record<string, string>) => (d.business ? ` ${d.business.replace(/\.$/, '')}.${d.gst ? ` GST no. ${d.gst}.` : ''}` : '');

type Copy = { title: string; body: string };
/** What each channel carries (N-ACC-1): push title/body, the text, the email subject/body/button. */
export type ChannelCopy = { href: string | null; push: Copy; sms: string; email: { subject: string; body: string; cta: string | null }; emailHref?: string };
/** `emailHref`: the email button opens another screen than the push (NTF-05 deposit: push → WAL-14, email → PAY-09). */
type Overrides = { push?: Partial<Copy>; sms?: string; email?: Partial<ChannelCopy['email']>; emailHref?: string };

/**
 * Per-channel wording from the NTF boards (Text message / Email panels). Anything not given here follows the inbox
 * copy: push = inbox title/body, text = "Nano Beauty: {body} {link}", email = inbox title/body and its link label.
 */
const CHANNELS: Record<string, (d: Record<string, string>, link: string) => Overrides> = {
  'NTF-01.booking_confirmed': (d, link) => ({
    sms: `Nano Beauty: you’re booked for ${d.service}, ${d.when}${d.professional ? ` with ${d.professional}` : ''}. Details and prep: ${link}`,
    email: { subject: `You’re booked: ${d.service}${d.day ? ` on ${d.day}` : ''}`, cta: 'View your visit' },
  }),
  'NTF-02.reminder': (d, link) =>
    d.rel
      ? {
          push: { title: d.rel === 'today' || d.rel === 'tomorrow' ? `${cap(d.rel)} at ${d.time}` : `${d.day} at ${d.time}` },
          sms: `Nano Beauty: reminder, ${d.service} ${d.rel} at ${d.time}.${d.freeRel ? ` Free changes until ${d.freeRel.replace(/^on /, '')} ${d.freeTime}:` : ''} ${link}`,
        }
      : {},
  'NTF-03.visit_changed': (d, link) => ({
    sms: `Nano Beauty: your visit moved to ${d.when}.${deposit(d)} ${link}`,
    email: { subject: `Your visit moved${d.day ? ` to ${d.day}` : ''}`, cta: 'View your visit' },
  }),
  'NTF-03.visit_request_approved': (d, link) =>
    d.when
      ? { sms: `Nano Beauty: your visit moved to ${d.when}.${deposit(d)} ${link}`, email: { subject: `Your visit moved${d.day ? ` to ${d.day}` : ''}`, cta: 'View your visit' } }
      : { sms: `Nano Beauty: your visit change was made. See the new time: ${link}`, email: { subject: 'Your visit change was made', cta: 'View your visit' } },
  visit_request_cancel_done: () => ({ email: { subject: 'Your visit is cancelled' } }),
  'NTF-04.visit_cancelled': () => ({ email: { subject: 'Your visit is cancelled' } }),
  // NTF-05 deposit email: "Deposit paid: $50.00 · receipt #R-10482", the push text plus where the deposit is kept.
  // NANO-17 full / financed: "Payment made", and the receipt rows (price, processing fee, total paid) when a fee was
  // charged, like PAY-09 ctx=financed (D-QA-60).
  payment_receipt: (d) =>
    d.ctx === 'full' || d.ctx === 'financed'
      ? {
          email: {
            subject: `Payment made: ${d.total || d.exact || d.amount}${d.reference ? ` · receipt #${d.reference}` : ''}`,
            body: `Payment made: ${d.amount}${d.item ? ` for ${d.item}` : ''}. Next, pick your time in Fresha.${feeRows(d)} Your payment is saved in Wallet and taken off your bill at the visit.${d.reference ? ` Receipt #${d.reference}.` : ''}${sellerLine(d)}`,
            cta: 'View receipt',
          },
          ...(d.orderId ? { emailHref: `/pay/receipt/${d.orderId}` } : {}),
        }
      : d.ctx === 'deposit'
      ? {
          email: {
            subject: `Deposit paid: ${d.exact || d.amount}${d.reference ? ` · receipt #${d.reference}` : ''}`,
            body: `Deposit paid: ${d.amount}${d.item ? ` for ${d.item}` : ''}. Next, pick your time in Fresha. Your deposit is saved in Wallet and taken off your bill at the visit.${d.reference ? ` Receipt #${d.reference}.` : ''}${sellerLine(d)}`,
            cta: 'View receipt',
          },
          ...(d.orderId ? { emailHref: `/pay/receipt/${d.orderId}` } : {}),
        }
      : {
          email: {
            subject: `Receipt ${d.reference}${d.amount ? `: ${d.amount}${d.kind ? ` ${d.kind}` : ''}` : ''}`,
            body: `${d.fee ? `Receipt: ${[d.amount, d.kind, d.item ? `for ${d.item}` : ''].filter(Boolean).join(' ')}.${feeRows(d)} Reference ${d.reference}.` : INBOX.payment_receipt!(d).body}${sellerLine(d)}`,
          },
        },
  refund_status: (d) => ({ email: { subject: d.status === 'succeeded' ? `Your ${d.amount ? `${d.amount} ` : ''}refund is on its way` : 'Your refund didn’t go through' } }),
  gift_scheduled: (d) => ({ email: { subject: `Your gift for ${d.name} is scheduled`, cta: 'View gift' } }),
  gift_sent: (d) => ({ email: { subject: `Your gift for ${d.name} was sent`, cta: 'View gift' } }),
  gift_voided: (d) => (d.name ? { email: { subject: `Your gift card for ${d.name} was cancelled` } } : {}),
  'NTF-13.etransfer_received': (d) => ({ email: { subject: `We’ve received your ${d.amount ? `${d.amount} ` : ''}e-Transfer` } }),
  'NTF-14.etransfer_not_received': (d) => ({ email: { subject: d.expired ? 'We haven’t matched your e-Transfer yet' : 'We haven’t received your e-Transfer' } }),
  'NTF-15.deposit_unbooked': (d) => ({
    email: { subject: `Your ${d.amount ? `${d.amount} ` : ''}${d.plan === 'full' || d.plan === 'financed' ? 'payment' : 'deposit'} is waiting` },
  }),
  // NTF-17: email subject the same as the push title (PAYMENT-RULES §7).
  'NTF-17.credit_from_prepayment': (d) => ({ email: { subject: `${d.amount} added to your clinic credit`, cta: 'Open Wallet' } }),
  'NTF-10.support_reply': (d, link) => {
    const about = d.topic ? ` about ${d.topic.toLowerCase()}` : '';
    const body = `Nano Beauty replied to your question${about}. Tap to read.`;
    return { push: { body }, sms: `Nano Beauty: we replied to your question${about}. Read it: ${link}`, email: { subject: 'We replied to your question', body } };
  },
};

/** NTF-07, sent straight to the recipient when the code is made (never through the outbox). */
export function giftReceivedCopy(d: { sender: string; amount: string; link: string }) {
  return {
    text: `Nano Beauty: ${d.sender} sent you a ${d.amount} gift card. Open it: ${d.link}`,
    subject: `${d.sender} sent you a Nano Beauty gift card`,
    body: `${d.sender} sent you a ${d.amount} Nano Beauty gift card. Open it: ${d.link}`,
    cta: 'Open your gift',
  };
}

/** Staff push copy (NTF-11, NTF-12 and the staff alerts). Opens the screen that needs them. */
export const STAFF_COPY: Record<string, (d: Record<string, string>) => { title: string; body: string; href: string }> = {
  // NTF-11 "New request: Jenna T. wants to move Thu 11:30. Inside 48 hours."
  'NTF-11.request_needs_you': (d) => ({
    title: 'New request',
    body: d.what
      ? `New request: ${d.who || 'A client'} wants to ${d.what}${d.when ? ` ${d.when}` : ''}.${d.late ? ` Inside ${d.late} hours.` : ''}`
      : `Reference ${d.reference ?? ''}`.trim(),
    href: d.requestId ? `/staff/requests/${d.requestId}` : '/staff/today',
  }),
  // NTF-12 "Maria submitted a price change for 12D HIFU. Review before it goes live." → STF-09 for that approval.
  'NTF-12.approval_needed': (d) => ({
    title: 'Approval needed',
    body: `${d.who || 'Someone'} submitted ${d.change || 'a change'} for ${d.item ?? ''}. Review before it goes live.`,
    href: d.approvalId ? `/staff/approvals/${d.approvalId}` : '/staff/approvals',
  }),
  approval_approved: (d) => ({ title: 'Published', body: d.item ?? '', href: '/staff' }),
  approval_sent_back: (d) => ({ title: 'Sent back to you', body: `${d.item ?? ''}${d.reason ? `: ${d.reason}` : ''}`, href: '/staff' }),
  approval_withdrawn: (d) => ({ title: 'Approval withdrawn', body: d.item ?? '', href: '/staff/approvals' }),
  // STF-14 "Ask an admin" (R5-DEV-11) → the person in Team, where the Owner changes roles.
  access_request: (d) => ({ title: 'Access request', body: `${d.who || 'A staff member'} asked for access (${d.permission ?? ''}). Change roles in Team.`, href: d.memberId ? `/staff/team/${d.memberId}` : '/staff/team' }),
  balance_help: (d) => ({ title: 'Balance question', body: `Reference ${d.reference ?? ''}`, href: '/staff/lookup' }),
  privacy_request: (d) => ({ title: d.kind === 'delete' ? 'Account deletion requested' : 'Data export requested', body: `Reference ${d.reference ?? ''}`, href: '/staff/customers' }),
  duplicate_refund_needs_attention: (d) => ({ title: 'Refund needs attention', body: `Payment ${d.attempt ?? ''}`, href: '/staff' }),
  // NTF-16 "New e-Transfer to confirm: Maria Chen · $50.00 · NB-7K4Q" → STF-44.
  'NTF-16.etransfer_to_confirm': (d) => ({
    title: 'e-Transfer to confirm',
    body: `New e-Transfer to confirm: ${[d.name || 'A client', d.amount, d.reference].filter(Boolean).join(' · ')}`,
    href: d.reference ? `/staff/etransfers/${d.reference}` : '/staff/etransfers',
  }),
  voided_gift_refund_failed: (d) => ({ title: 'Refund for a voided gift card failed', body: `Reference ${d.reference ?? ''}`, href: d.instrumentId ? `/staff/gift-cards/${d.instrumentId}` : '/staff/gift-cards' }),
};

export type DeliveryKind = 'transactional' | 'reminder' | 'staff';
export interface DeliverySpec {
  ntf: NtfId | null;
  kind: DeliveryKind;
  channels: Channel[];
  /** Answers something the person just did (receipt, counter use): not held back by quiet hours. */
  urgent?: boolean;
  /** An ACC-03 switch that turns it off (kind `reminder` always follows `reminders`). */
  preference?: 'reminders';
}

/**
 * Spec 3 channels per outbox template. Templates missing here are inbox-only (the person's own action, e.g. "request
 * sent"). Gift codes (NTF-07) never enter the outbox: the text goes straight to the recipient when the code is made.
 * Support replies (NTF-10) already went out by the channel staff chose; the outbox adds the push.
 */
export const DELIVERY: Record<string, DeliverySpec> = {
  'NTF-01.booking_confirmed': { ntf: 'NTF-01', kind: 'transactional', channels: ['push', 'sms', 'email'] },
  'NTF-02.reminder': { ntf: 'NTF-02', kind: 'reminder', channels: ['push', 'sms'] },
  'NTF-03.visit_changed': { ntf: 'NTF-03', kind: 'transactional', channels: ['push', 'sms', 'email'] },
  'NTF-03.visit_request_approved': { ntf: 'NTF-03', kind: 'transactional', channels: ['push', 'sms', 'email'] },
  visit_request_cancel_done: { ntf: 'NTF-04', kind: 'transactional', channels: ['push', 'sms', 'email'] },
  visit_request_declined: { ntf: null, kind: 'transactional', channels: ['push', 'sms'] },
  visit_request_call_needed: { ntf: null, kind: 'transactional', channels: ['push', 'sms'] },
  'NTF-04.visit_cancelled': { ntf: 'NTF-04', kind: 'transactional', channels: ['push', 'sms', 'email'] },
  payment_receipt: { ntf: 'NTF-05', kind: 'transactional', channels: ['email', 'push'], urgent: true },
  refund_status: { ntf: 'NTF-06', kind: 'transactional', channels: ['push', 'email'] },
  gift_scheduled: { ntf: 'NTF-08', kind: 'transactional', channels: ['push', 'email'], urgent: true },
  gift_sent: { ntf: 'NTF-08', kind: 'transactional', channels: ['push', 'email'] },
  gift_claimed: { ntf: 'NTF-08', kind: 'transactional', channels: ['push'] },
  gift_voided: { ntf: null, kind: 'transactional', channels: ['push', 'email'] },
  'NTF-09.package_session_used': { ntf: 'NTF-09', kind: 'transactional', channels: ['push'], urgent: true },
  value_used: { ntf: 'NTF-09', kind: 'transactional', channels: ['push'], urgent: true },
  'NTF-09.deposit_applied': { ntf: 'NTF-09', kind: 'transactional', channels: ['push'], urgent: true },
  'NTF-09.deposit_undone': { ntf: 'NTF-09', kind: 'transactional', channels: ['push'], urgent: true },
  'NTF-10.support_reply': { ntf: 'NTF-10', kind: 'transactional', channels: ['push'] },
  'NTF-11.request_needs_you': { ntf: 'NTF-11', kind: 'staff', channels: ['push'], urgent: true },
  'NTF-12.approval_needed': { ntf: 'NTF-12', kind: 'staff', channels: ['push'], urgent: true },
  approval_approved: { ntf: null, kind: 'staff', channels: ['push'] },
  approval_sent_back: { ntf: null, kind: 'staff', channels: ['push'] },
  approval_withdrawn: { ntf: null, kind: 'staff', channels: ['push'] },
  access_request: { ntf: null, kind: 'staff', channels: ['push'] },
  balance_help: { ntf: null, kind: 'staff', channels: ['push'] },
  privacy_request: { ntf: null, kind: 'staff', channels: ['push'] },
  duplicate_refund_needs_attention: { ntf: null, kind: 'staff', channels: ['push'], urgent: true },
  voided_gift_refund_failed: { ntf: null, kind: 'staff', channels: ['push'], urgent: true },
  // NANO-16: channels as the NTF-13/14/15/16 boards list them. 13/14 are "Booking messages" (always on, like receipts);
  // NTF-15 is a nudge, not an answer to something just done, so it follows ACC-03 "Appointment reminders" (Phase 6).
  'NTF-13.etransfer_received': { ntf: 'NTF-13', kind: 'transactional', channels: ['push', 'email'], urgent: true },
  'NTF-14.etransfer_not_received': { ntf: 'NTF-14', kind: 'transactional', channels: ['push', 'email'] },
  'NTF-15.deposit_unbooked': { ntf: 'NTF-15', kind: 'transactional', channels: ['push', 'email'], preference: 'reminders' },
  'NTF-16.etransfer_to_confirm': { ntf: 'NTF-16', kind: 'staff', channels: ['push'], urgent: true },
  // NTF-17 (NANO-17): same channels as NTF-13; it answers the visit just settled at the desk.
  'NTF-17.credit_from_prepayment': { ntf: 'NTF-17', kind: 'transactional', channels: ['push', 'email'], urgent: true },
};

/** Every channel's copy for one notification, or null for a template nobody is sent. */
export function renderChannels(template: string, data: Record<string, string>): ChannelCopy | null {
  const staff = STAFF_COPY[template];
  if (staff) {
    const s = staff(data);
    return { href: s.href, push: { title: s.title, body: s.body }, sms: `Nano Beauty: ${lcFirst(s.body)} ${linkTo(s.href)}`, email: { subject: s.title, body: s.body, cta: null } };
  }
  const inbox = INBOX[template];
  if (!inbox) return null;
  const v = inbox(data);
  const link = linkTo(v.href);
  const o = CHANNELS[template]?.(data, link) ?? {};
  const push = { title: o.push?.title ?? v.title, body: o.push?.body ?? v.body };
  return {
    href: v.href,
    push,
    sms: o.sms ?? `Nano Beauty: ${lcFirst(push.body)} ${link}`,
    email: { subject: o.email?.subject ?? v.title, body: o.email?.body ?? push.body, cta: o.email?.cta ?? v.hrefLabel },
    ...(o.emailHref ? { emailHref: o.emailHref } : {}),
  };
}

/** Push copy: title, body and the in-app path to open. */
export function render(template: string, data: Record<string, string>): { title: string; body: string; href: string | null } | null {
  const c = renderChannels(template, data);
  return c ? { ...c.push, href: c.href } : null;
}
