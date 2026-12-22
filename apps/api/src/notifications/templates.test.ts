import { describe, expect, it } from 'vitest';
import { atSendTime, changePhrase, DELIVERY, giftReceivedCopy, INBOX, knownAs, relativeDay, render, renderChannels, STAFF_COPY, visitWhen } from './templates';

// Board sample data (NTF-01 … NTF-12). Instants are in October, where every tz data version agrees on BC time (D-QA-13).
const TZ = 'America/Vancouver';
const THU = visitWhen(new Date('2025-10-16T21:30:00Z'), TZ); // Thu 16 Oct 2025, 2:30 pm
const TUE = visitWhen(new Date('2026-10-20T17:00:00Z'), TZ); // Tue 20 Oct, 10:00 am
const LINK = 'https://app.nanobeautystar.com/visits/v1';

describe('board copy per template and channel (N-ACC-1, N-ACC-6, NG-WP-6)', () => {
  it('NTF-01 booking confirmed: push, text, email subject and button', () => {
    const c = renderChannels('NTF-01.booking_confirmed', { visitId: 'v1', service: '12D HIFU', ...THU, professional: knownAs('Nazanin (Naz)') })!;
    expect(c.push).toEqual({ title: 'You’re booked', body: 'You’re booked: 12D HIFU, Thu 16 Oct at 2:30 pm with Naz. See details and prep in the app.' });
    expect(c.sms).toBe(`Nano Beauty: you’re booked for 12D HIFU, Thu 16 Oct, 2:30 pm with Naz. Details and prep: ${LINK}`);
    expect(c.email).toEqual({ subject: 'You’re booked: 12D HIFU on Thu 16 Oct', body: c.push.body, cta: 'View your visit' });
  });

  it('NTF-02 reminder: relative day, free-change deadline; inbox title "Your visit is tomorrow"', () => {
    const now = Date.parse('2026-10-15T21:30:00Z'); // Wed 2:30 pm, the visit is tomorrow 2:30 pm
    const d = { visitId: 'v1', service: '12D HIFU', ...THU, rel: relativeDay(Date.parse('2026-10-16T21:30:00Z'), now, TZ), freeRel: relativeDay(now + 3600_000, now, TZ), freeTime: '2:30 pm' };
    const c = renderChannels('NTF-02.reminder', d)!;
    expect(c.push).toEqual({ title: 'Tomorrow at 2:30 pm', body: 'Reminder: 12D HIFU tomorrow at 2:30 pm. Free changes end today at 2:30 pm.' });
    expect(c.sms).toBe(`Nano Beauty: reminder, 12D HIFU tomorrow at 2:30 pm. Free changes until today 2:30 pm: ${LINK}`);
    expect(render('NTF-02.reminder', d)!.title).toBe('Tomorrow at 2:30 pm');
    expect(renderChannels('NTF-02.reminder', { ...d, freeRel: '' })!.push.body).toBe('Reminder: 12D HIFU tomorrow at 2:30 pm.');
  });

  it('R5-NTF-2: a 72 h reminder with a 24 h free-change window reads "Free changes until Sat 17 Oct", never "until on"', () => {
    const startsAt = Date.parse('2026-10-18T21:30:00Z'); // Sun 18 Oct 2:30 pm clinic time
    const data = { visitId: 'v1', service: '12D HIFU', startsAt: new Date(startsAt).toISOString(), freeEndsAt: new Date(startsAt - 24 * 3600_000).toISOString(), tz: TZ };
    const c = renderChannels('NTF-02.reminder', atSendTime('NTF-02.reminder', data, startsAt - 72 * 3600_000))!;
    expect(c.sms).toContain('Free changes until Sat 17 Oct 2:30 pm:');
    expect(c.sms).not.toContain('until on');
    expect(c.push.body).toContain('Free changes end on Sat 17 Oct at 2:30 pm.');
  });

  it('NTF-03 visit moved: deposit carries over; email "Your visit moved to Tue 20 Oct"', () => {
    const c = renderChannels('NTF-03.visit_changed', { visitId: 'v1', service: '12D HIFU', ...TUE, deposit: '1' })!;
    expect(c.push).toEqual({ title: 'Your visit moved', body: 'Your visit moved to Tue 20 Oct at 10:00 am. Your deposit carries over.' });
    expect(c.sms).toBe(`Nano Beauty: your visit moved to Tue 20 Oct, 10:00 am. Your deposit carries over. ${LINK}`);
    expect(c.email).toMatchObject({ subject: 'Your visit moved to Tue 20 Oct', cta: 'View your visit' });
    expect(renderChannels('NTF-03.visit_changed', { visitId: 'v1', ...TUE, deposit: '' })!.push.body).toBe('Your visit moved to Tue 20 Oct at 10:00 am.');
  });

  it('NTF-03 approved request: never "approved"; without a known new time it says the change was made', () => {
    const c = renderChannels('NTF-03.visit_request_approved', { visitId: 'v1', reference: 'NB-R1', deposit: '1' })!;
    expect(c.push).toEqual({ title: 'Your change was made', body: 'Open your visit to see the new time.' });
    expect(JSON.stringify(c)).not.toContain('approved');
  });

  it('NTF-04 cancelled: names the treatment; no deposit outcome the server does not know', () => {
    const c = renderChannels('NTF-04.visit_cancelled', { visitId: 'v1', service: '12D HIFU', ...THU, depositAmount: '$50' })!;
    expect(c.push).toEqual({ title: 'Visit cancelled', body: 'Your 12D HIFU visit is cancelled. Your $50 deposit follows the clinic’s policy.' });
    expect(c.email.subject).toBe('Your visit is cancelled');
    expect(c.href).toBe('/visits/v1/cancelled');
    expect(renderChannels('NTF-04.visit_cancelled', { visitId: 'v1', service: '12D HIFU', depositAmount: '' })!.push.body).toBe('Your 12D HIFU visit is cancelled.');
  });

  it('R5-NTF-1: cancel request marked done reads like NTF-04, reference last', () => {
    const c = renderChannels('visit_request_cancel_done', { service: '12D HIFU', reference: 'REQ-1', visitId: 'v1' })!;
    expect(c.push.title).toBe('Visit cancelled');
    expect(c.push.body.startsWith('Your 12D HIFU visit is cancelled.')).toBe(true);
    expect(c.push.body.endsWith('Reference REQ-1.')).toBe(true);
    expect(c.sms.startsWith('Nano Beauty: your 12D HIFU visit is cancelled.')).toBe(true);
    expect(c.email.subject).toBe('Your visit is cancelled');
    expect(c.email.cta).toBe('See what happens next');
    // Regression (QA-GATE §D): a row stored before R5-NTF-1 has no service; the inbox re-renders it at read time.
    expect(INBOX.visit_request_cancel_done!({ reference: 'REQ-0', visitId: 'v0' }).body).toBe('Your visit is cancelled. Reference REQ-0.');
  });

  it('NTF-05 receipt: board copy with cents', () => {
    const c = renderChannels('payment_receipt', { orderId: 'o1', reference: 'PAY-88213', amount: '$50.00', item: '12D HIFU', kind: 'deposit' })!;
    expect(c.push).toEqual({ title: 'Payment received', body: 'Receipt: $50.00 deposit for 12D HIFU. Reference PAY-88213.' });
    expect(c.email).toMatchObject({ subject: 'Receipt PAY-88213: $50.00 deposit', cta: 'View receipt' });
    expect(renderChannels('payment_receipt', { orderId: 'o2', reference: 'NB-1', amount: '$100.00', item: 'Sara', kind: 'gift card' })!.push.body).toBe('Receipt: $100.00 gift card for Sara. Reference NB-1.');
  });

  it('R4-ACC-1: atSendTime works out today / tomorrow / a day, and drops a passed free-change time', () => {
    const tz = 'America/Vancouver';
    const data = { startsAt: '2026-10-23T05:30:00.000Z', freeEndsAt: '2026-10-22T05:30:00.000Z', tz };
    expect(atSendTime('NTF-02.reminder', data, Date.parse('2026-10-21T15:00:00Z'))).toMatchObject({ rel: 'tomorrow', freeRel: 'today', freeTime: '10:30 pm' });
    expect(atSendTime('NTF-02.reminder', data, Date.parse('2026-10-22T15:00:00Z'))).toMatchObject({ rel: 'today', freeRel: '', freeTime: '' });
    expect(atSendTime('NTF-02.reminder', data, Date.parse('2026-10-20T15:00:00Z')).rel).toBe('on Thu 22 Oct');
    expect(atSendTime('payment_receipt', { a: '1' }, 0)).toEqual({ a: '1' });
  });

  it('NG-WP-6: change phrases are plain words with the right article', () => {
    expect(changePhrase(['price'])).toBe('a price change');
    expect(changePhrase(['offerTerms'])).toBe('an offer terms change');
    expect(changePhrase(['price', 'offerTerms'])).toBe('a price and offer terms change');
    expect(changePhrase(['price', 'offerTerms'], { article: false })).toBe('Price and offer terms change');
  });

  it('NTF-06 refund on its way', () => {
    const c = renderChannels('refund_status', { status: 'succeeded', amount: '$50', reference: 'RF-1' })!;
    expect(c.push.body).toBe('Your $50 refund is on its way. It can take 5 to 10 business days to show.');
    expect(c.email).toMatchObject({ subject: 'Your $50 refund is on its way', cta: 'See history' });
  });

  it('NTF-07 gift received (text and email, straight to the recipient)', () => {
    const c = giftReceivedCopy({ sender: 'Leila', amount: '$100', link: 'https://app.nanobeautystar.com/gift/7K2Q' });
    expect(c).toEqual({
      text: 'Nano Beauty: Leila sent you a $100 gift card. Open it: https://app.nanobeautystar.com/gift/7K2Q',
      subject: 'Leila sent you a Nano Beauty gift card',
      body: 'Leila sent you a $100 Nano Beauty gift card. Open it: https://app.nanobeautystar.com/gift/7K2Q',
      cta: 'Open your gift',
    });
  });

  it('NTF-08 gift scheduled: email subject and button', () => {
    expect(renderChannels('gift_scheduled', { name: 'Sara', when: 'Thu 24 Dec, 9:00 am', instrumentId: 'g1' })!.email).toMatchObject({ subject: 'Your gift for Sara is scheduled', cta: 'View gift' });
  });

  it('NTF-09 session used: count before the short name, then what is left', () => {
    expect(render('NTF-09.package_session_used', { label: 'SQT Bio-Microneedling · 4 sessions', sessions: '1', left: '1', total: '4', until: 'Mar 2027' })!.body).toBe('1 SQT Bio-Microneedling session used today. 1 of 4 left, valid until Mar 2027.');
    expect(render('NTF-09.package_session_used', { label: 'SQT', sessions: '1', left: '1', total: '4', until: 'Mar 2027' })!.body).toBe('1 SQT session used today. 1 of 4 left, valid until Mar 2027.');
  });

  it('NTF-10 support reply: the lock screen names the topic only; the inbox keeps the reply', () => {
    const d = { id: '42', reference: 'SUP-3321', message: 'Yes, you can shave the day before.', topic: 'Laser' };
    const c = renderChannels('NTF-10.support_reply', d)!;
    expect(c.push).toEqual({ title: 'New reply from Nano Beauty', body: 'Nano Beauty replied to your question about laser. Tap to read.' });
    expect(c.sms).toBe('Nano Beauty: we replied to your question about laser. Read it: https://app.nanobeautystar.com/account/inbox/42');
    expect(c.email).toMatchObject({ subject: 'We replied to your question', cta: 'Read the reply' });
    expect(JSON.stringify({ push: c.push, sms: c.sms, email: c.email })).not.toContain(d.message);
    expect(c.href).toBe('/account/inbox/42');
  });

  it('NTF-11 and NTF-12 staff pushes', () => {
    expect(STAFF_COPY['NTF-11.request_needs_you']!({ who: 'Jenna T.', what: 'move', when: 'Thu 11:30', late: '48', requestId: 'r1' })).toEqual({
      title: 'New request',
      body: 'New request: Jenna T. wants to move Thu 11:30. Inside 48 hours.',
      href: '/staff/requests/r1',
    });
    expect(STAFF_COPY['NTF-11.request_needs_you']!({ who: 'Jenna T.', what: 'move', when: 'Thu 11:30', late: '' }).body).toBe('New request: Jenna T. wants to move Thu 11:30.');
    expect(STAFF_COPY['NTF-12.approval_needed']!({ who: 'Maria', change: 'a price change', item: '12D HIFU', approvalId: 'a1' })).toEqual({
      title: 'Approval needed',
      body: 'Maria submitted a price change for 12D HIFU. Review before it goes live.',
      href: '/staff/approvals/a1',
    });
  });

  it('a voided gift tells the buyer "refunded" only when money went back (NG-WP-2)', () => {
    expect(render('gift_voided', { instrumentId: 'g1', name: 'Sara', refunded: '' })).toEqual({
      title: 'Your gift card for Sara was cancelled',
      body: 'The clinic cancelled it. Contact them if you have questions.',
      href: '/wallet/gift-cards/g1',
    });
    expect(render('gift_voided', { instrumentId: 'g1', name: 'Sara', refunded: '1' })!.body).toBe('The clinic cancelled it and refunded you. Refunds take 5 to 10 business days.');
    expect(render('gift_voided', { instrumentId: 'g1' })!.title).toBe('A gift card was cancelled');
  });

  // NANO-16 boards NTF-05 ctx=deposit, NTF-13, NTF-14, NTF-15, NTF-16 (design v1.3 fixtures). Every channel the board shows.
  const APP = 'https://app.nanobeautystar.com';
  it('NTF-05 ctx=deposit: push opens WAL-14, email "Deposit paid: $50.00 · receipt #R-10482" opens PAY-09', () => {
    const c = renderChannels('payment_receipt', { orderId: 'o1', reference: 'R-10482', amount: '$50', exact: '$50.00', item: '12D HIFU', kind: 'deposit', ctx: 'deposit', instrumentId: 'd1' })!;
    expect(DELIVERY.payment_receipt!.channels).toEqual(['email', 'push']);
    expect(c.push).toEqual({ title: 'Deposit paid', body: 'Deposit paid: $50 for 12D HIFU. Next, pick your time in Fresha.' });
    expect(c.href).toBe('/wallet/deposits/d1');
    expect(c.email).toEqual({
      subject: 'Deposit paid: $50.00 · receipt #R-10482',
      body: 'Deposit paid: $50 for 12D HIFU. Next, pick your time in Fresha. Your deposit is saved in Wallet and taken off your bill at the visit. Receipt #R-10482.',
      cta: 'View receipt',
    });
    expect(c.emailHref).toBe('/pay/receipt/o1');
    // Older rows (before the instrument id was stored) still open the receipt.
    expect(render('payment_receipt', { orderId: 'o1', reference: 'R-1', amount: '$50', item: '12D HIFU', ctx: 'deposit' })!.href).toBe('/pay/receipt/o1');
  });

  it('NF-84 (D-QA-80): every NTF-05 email ends with the business name and, when set, the GST number; push and text do not', () => {
    const base = { orderId: 'o1', reference: 'R-1', amount: '$550', exact: '$550.00', item: '12D HIFU' };
    const fee = { price: '$550.00', fee: '$35.43', total: '$585.43' };
    const forms: Record<string, string>[] = [{ ctx: 'full' }, { ctx: 'financed', method: 'Klarna', ...fee }, { ctx: 'deposit' }, { kind: 'package' }, { kind: 'package', ...fee }, { kind: 'gift card' }];
    for (const form of forms) {
      const of = (seller: Record<string, string>) => renderChannels('payment_receipt', { ...base, ...form, ...seller })!;
      const none = of({}); // rows stored before this have neither
      const name = of({ business: 'Nano Beauty', gst: '' });
      const both = of({ business: 'Test Legal Name Ltd.', gst: '123456789 RT0001' });
      expect(none.email.body).not.toMatch(/GST|undefined/);
      expect(name.email.body).toBe(`${none.email.body} Nano Beauty.`);
      expect(both.email.body).toBe(`${none.email.body} Test Legal Name Ltd. GST no. 123456789 RT0001.`);
      expect([both.push, both.sms]).toEqual([none.push, none.sms]);
    }
  });

  it('NTF-13 e-Transfer confirmed: push and email', () => {
    const c = renderChannels('NTF-13.etransfer_received', { amount: '$50', reference: 'NB-7K4Q', orderId: 'o1' })!;
    expect(DELIVERY['NTF-13.etransfer_received']).toMatchObject({ ntf: 'NTF-13', kind: 'transactional', channels: ['push', 'email'] });
    expect(c.push).toEqual({ title: 'e-Transfer received', body: 'We’ve received your $50 e-Transfer (NB-7K4Q). You can book your time in Fresha now.' });
    expect(c.email).toEqual({ subject: 'We’ve received your $50 e-Transfer', body: c.push.body, cta: 'Book in Fresha' });
    expect(c.href).toBe('/pay/etransfer/status');
  });

  it('NTF-13 / NTF-14 for a full e-Transfer (PAYMENT-RULES §7): the wording names the e-Transfer, never "deposit", with the value', () => {
    const received = renderChannels('NTF-13.etransfer_received', { amount: '$550', reference: 'NB-3P9X', orderId: 'o1', plan: 'full' })!;
    expect(received.push.body).toBe('We’ve received your $550 e-Transfer (NB-3P9X). You can book your time in Fresha now.');
    expect(received.email.subject).toBe('We’ve received your $550 e-Transfer');
    const missed = renderChannels('NTF-14.etransfer_not_received', { reference: 'NB-3P9X', plan: 'full' })!;
    for (const text of [received.push.title, received.push.body, missed.push.title, missed.push.body, missed.email.subject]) expect(text).not.toMatch(/deposit/i);
  });

  it('NTF-14 e-Transfer not received: push and email', () => {
    const c = renderChannels('NTF-14.etransfer_not_received', { reference: 'NB-7K4Q' })!;
    expect(DELIVERY['NTF-14.etransfer_not_received']).toMatchObject({ ntf: 'NTF-14', kind: 'transactional', channels: ['push', 'email'] });
    expect(c.push).toEqual({ title: 'e-Transfer not received', body: 'We haven’t received your e-Transfer for NB-7K4Q. Check your bank app, or pay another way in the app.' });
    expect(c.email).toEqual({ subject: 'We haven’t received your e-Transfer', body: c.push.body, cta: 'Pay another way' });
    expect(c.href).toBe('/pay/etransfer/status');
  });

  it('NTF-15 deposit paid, not booked: push and email, opens WAL-14; follows the reminders switch', () => {
    const c = renderChannels('NTF-15.deposit_unbooked', { instrumentId: 'd1', amount: '$50', label: '12D HIFU' })!;
    expect(DELIVERY['NTF-15.deposit_unbooked']).toMatchObject({ ntf: 'NTF-15', kind: 'transactional', channels: ['push', 'email'], preference: 'reminders' });
    expect(c.push).toEqual({ title: 'Your deposit is waiting', body: 'Your $50 deposit is waiting. Pick your time in Fresha whenever you’re ready.' });
    expect(c.email).toEqual({ subject: 'Your $50 deposit is waiting', body: c.push.body, cta: 'Book in Fresha' });
    expect(c.href).toBe('/wallet/deposits/d1');
    expect(c.sms).toBe(`Nano Beauty: your $50 deposit is waiting. Pick your time in Fresha whenever you’re ready. ${APP}/wallet/deposits/d1`);
  });

  it('NTF-16 staff e-Transfer to confirm: push only, opens STF-44', () => {
    expect(DELIVERY['NTF-16.etransfer_to_confirm']).toMatchObject({ ntf: 'NTF-16', kind: 'staff', channels: ['push'] });
    expect(render('NTF-16.etransfer_to_confirm', { name: 'Maria Chen', amount: '$50.00', reference: 'NB-7K4Q' })).toEqual({
      title: 'e-Transfer to confirm',
      body: 'New e-Transfer to confirm: Maria Chen · $50.00 · NB-7K4Q',
      href: '/staff/etransfers/NB-7K4Q',
    });
  });

  it('relative days follow the clinic calendar', () => {
    const now = Date.parse('2026-10-15T21:30:00Z');
    expect(relativeDay(now, now, TZ)).toBe('today');
    expect(relativeDay(now + 86_400_000, now, TZ)).toBe('tomorrow');
    expect(relativeDay(now + 2 * 86_400_000, now, TZ)).toBe('on Sat 17 Oct');
  });
});
