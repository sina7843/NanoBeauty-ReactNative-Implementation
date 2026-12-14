import { inboxIcon, inboxRowHref, inboxSummary } from './inbox';

test('inbox icon follows the destination (WP-27)', () => {
  expect(inboxIcon('/visits/a1')).toBe('calendar-check');
  expect(inboxIcon('/offers/o1')).toBe('ticket');
  expect(inboxIcon('/pay/receipt/r1')).toBe('receipt');
  expect(inboxIcon('/wallet/gift-cards/g1')).toBe('gift');
  expect(inboxIcon('/wallet')).toBe('wallet');
  expect(inboxIcon('/walletx')).toBe('envelope-simple');
  expect(inboxIcon(null)).toBe('envelope-simple');
});

test('R5-ICN-1: the message type picks the ACC-04 icon first', () => {
  expect(inboxIcon('/visits/a1', 'NTF-01.booking_confirmed')).toBe('check-circle');
  expect(inboxIcon('/visits/a1', 'NTF-02.reminder')).toBe('calendar-check');
  expect(inboxIcon('/wallet/deposits/d1', 'payment_receipt')).toBe('receipt');
  expect(inboxIcon('/wallet', 'gift_voided')).toBe('gift');
  expect(inboxIcon('/offers/o1', 'something_new')).toBe('ticket');
});

test('R5-ACC-1: a row opens its destination; reminders and messages without one open ACC-05', () => {
  expect(inboxRowHref({ id: '1', href: '/visits/a1', template: 'NTF-01.booking_confirmed' })).toBe('/visits/a1');
  expect(inboxRowHref({ id: '2', href: '/visits/a1', template: 'NTF-02.reminder' })).toBeNull();
  expect(inboxRowHref({ id: '3', href: null, template: 'x' })).toBeNull();
  expect(inboxRowHref({ id: '9', href: '/account/inbox/9', template: 'NTF-10.support_reply' })).toBeNull();
});

test('inbox summary is the first sentence', () => {
  expect(inboxSummary({ body: 'Laser Hair Removal, Thu 16 Oct, 2:30 pm. See you then.' })).toBe('Laser Hair Removal, Thu 16 Oct, 2:30 pm');
  expect(inboxSummary({ body: 'Reference DR-1042.' })).toBe('Reference DR-1042');
});
