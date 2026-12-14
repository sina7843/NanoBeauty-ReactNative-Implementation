import { NTF_IDS, otpVerifyResponseSchema, redactText } from '@nano/contracts';
import { afterEach, describe, expect, it } from 'vitest';
import { buildApp } from '../app';
import { openDb } from '../db';
import { createDevIntegrations } from '../integrations';
import { migrate } from '../migrate';
import { onboard } from '../testOnboard';
import { notify } from '../visits/routes';
import { deliverPushMessages, dispatchDue, queueReminders, STAFF_PUSH } from './dispatch';
import { DELIVERY, formatWhen, formatWhenZoned, render } from './templates';

let close: (() => Promise<unknown>) | undefined;
afterEach(async () => {
  await close?.();
  close = undefined;
});

const CUSTOMER = ['6045550123', '+16045550123'] as const;
const OTHER = ['6045550144', '+16045550144'] as const;
const OWNER = ['7785550111', '+17785550111'] as const;
const EDITOR = ['7785550122', '+17785550122'] as const;
// 10:00 Pacific (17:00 UTC): outside quiet hours.
const DAY = Date.parse('2026-10-06T17:00:00Z');
// 23:00 Pacific: inside quiet hours (9 pm–8 am).
const NIGHT = Date.parse('2026-10-07T06:00:00Z');

async function setup(options: { sampleFresha?: boolean } = {}) {
  const db = await openDb(process.env.TEST_DATABASE_URL);
  await migrate(db);
  await db.exec(
    'TRUNCATE push_messages, staff_invites, catalog_imports, media, approvals, balance_help_cases, ledger_entries, wallet_instruments, refunds, provider_events, payment_attempts, orders, privacy_requests, customer_preferences, notifications, visit_requests, booking_handoffs, visits, audit_entries, staff_roles, consents, used_refresh_tokens, sessions, auth_locks, otp_challenges, support_questions, promo_redemptions, legacy_match_cases, customers CASCADE;',
  );
  await db.exec(`UPDATE app_settings SET settings = settings || '{"reminderSender": "fresha", "bookingMode": "handoff"}'::jsonb WHERE id = 1;`);
  const clock = { t: DAY };
  const dev = createDevIntegrations({ now: () => clock.t, sampleFresha: options.sampleFresha });
  const app = buildApp({ config: { NODE_ENV: 'test', LOG_LEVEL: 'silent' }, db, integrations: dev.integrations, auth: { now: () => clock.t, devOtpSink: dev.otpSink } });
  close = () => app.close();
  const req = (method: 'GET' | 'POST' | 'PUT', url: string, token?: string, payload?: object) =>
    app.inject({ method, url, ...(payload ? { payload } : {}), headers: token ? { authorization: `Bearer ${token}` } : {} });
  async function signIn(phone: string, e164: string, role?: string) {
    clock.t += 31_000;
    if (role) {
      await db.query(`INSERT INTO customers (phone_e164, first_name) VALUES ($1, $2) ON CONFLICT (phone_e164) DO NOTHING`, [e164, role]);
      await db.query(`INSERT INTO staff_roles (customer_id, role) SELECT id, $2 FROM customers WHERE phone_e164 = $1 ON CONFLICT DO NOTHING`, [e164, role]);
    }
    const { challengeId } = (await req('POST', '/v1/auth/otp/start', undefined, { phone })).json();
    const token = otpVerifyResponseSchema.parse((await req('POST', '/v1/auth/otp/verify', undefined, { challengeId, code: dev.otpSink.get(e164)! })).json()).accessToken;
    await onboard(db, e164);
    return token;
  }
  const idOf = async (e164: string) => (await db.query<{ id: string }>('SELECT id FROM customers WHERE phone_e164 = $1', [e164]))[0]!.id;
  const deliveries = async () =>
    db.query<{ template: string; channel: string; status: string; reason: string | null }>(
      'SELECT n.template, d.channel, d.status, d.reason FROM notification_deliveries d JOIN notifications n ON n.id = d.notification_id ORDER BY d.id',
    );
  const sent = (channel: string) => dev.outbox.filter((m) => m.channel === channel);
  return { db, dev, clock, req, signIn, idOf, deliveries, sent };
}

describe('templates (spec 3, NOTIF 06)', () => {
  it('every outbox template renders with an in-app destination; NTF-01–12 are all covered', () => {
    const covered = new Set(Object.values(DELIVERY).map((d) => d.ntf));
    // NTF-07 (gift received) is sent straight to the recipient when the code is made, never stored in the outbox.
    expect(NTF_IDS.filter((id) => id !== 'NTF-07' && !covered.has(id))).toEqual([]);
    for (const template of Object.keys(DELIVERY)) {
      const msg = render(template, { visitId: 'v1', instrumentId: 'i1', orderId: 'o1', requestId: 'r1', reference: 'NB-1', service: 'HIFU', when: 'Fri 16 Oct', label: 'SQT', name: 'Sara', item: 'HIFU', status: 'succeeded', message: 'Hi' });
      expect(msg, template).not.toBeNull();
      expect(msg!.href ?? '/', template).toMatch(/^\//);
    }
  });
});

describe('dispatcher (NOTIF 01, 05; delivery state)', () => {
  it('sends each approved channel once, records what was skipped, and keeps the inbox copy', async () => {
    const t = await setup();
    const token = await t.signIn(...CUSTOMER);
    expect((await t.req('POST', '/v1/me/devices', token, { token: 'ExponentPushToken[abc123]', platform: 'ios' })).statusCode).toBe(200);
    const id = await t.idOf(CUSTOMER[1]);
    await notify(t.db, { audience: 'customer', customerId: id, template: 'payment_receipt', data: { reference: 'PAY-1', orderId: 'o1' }, now: t.clock.t });
    await dispatchDue(t.db, t.dev.integrations, t.clock.t);
    await dispatchDue(t.db, t.dev.integrations, t.clock.t); // a second run sends nothing more
    expect(await t.deliveries()).toEqual([
      { template: 'payment_receipt', channel: 'email', status: 'skipped', reason: 'no_email' },
      { template: 'payment_receipt', channel: 'push', status: 'sent', reason: null },
    ]);
    expect(t.sent('push')).toHaveLength(1);
    expect(t.sent('push')[0]!.data).toMatchObject({ title: 'Payment received', href: '/pay/receipt/o1' });
    expect((await t.req('GET', '/v1/me/inbox', token)).json().items[0].title).toBe('Payment received');
  });

  it('a failed send is recorded as failed, not sent', async () => {
    const t = await setup();
    const token = await t.signIn(...CUSTOMER);
    await t.req('POST', '/v1/me/devices', token, { token: 'ExponentPushToken[abc123]', platform: 'android' });
    t.dev.integrations.messages.send = async () => {
      throw new Error('down');
    };
    await notify(t.db, { audience: 'customer', customerId: await t.idOf(CUSTOMER[1]), template: 'value_used', data: { label: 'Credit' }, now: t.clock.t });
    await dispatchDue(t.db, t.dev.integrations, t.clock.t);
    expect(await t.deliveries()).toEqual([{ template: 'value_used', channel: 'push', status: 'failed', reason: 'provider_error' }]);
  });

  it('quiet hours hold texts and non-urgent pushes until morning; urgent ones and email go now', async () => {
    const t = await setup();
    const token = await t.signIn(...CUSTOMER);
    await t.req('POST', '/v1/me/devices', token, { token: 'ExponentPushToken[abc123]', platform: 'ios' });
    const id = await t.idOf(CUSTOMER[1]);
    t.clock.t = NIGHT;
    await notify(t.db, { audience: 'customer', customerId: id, template: 'visit_request_declined', data: { reference: 'NB-R1', visitId: 'v1' }, now: t.clock.t });
    await notify(t.db, { audience: 'customer', customerId: id, template: 'NTF-09.package_session_used', data: { label: 'SQT' }, now: t.clock.t });
    await dispatchDue(t.db, t.dev.integrations, t.clock.t);
    expect((await t.deliveries()).map((d) => d.template)).toEqual(['NTF-09.package_session_used']);
    t.clock.t = NIGHT + 10 * 3600_000; // 9:00 Pacific
    await dispatchDue(t.db, t.dev.integrations, t.clock.t);
    expect(await t.deliveries()).toEqual(
      expect.arrayContaining([
        { template: 'visit_request_declined', channel: 'push', status: 'sent', reason: null },
        { template: 'visit_request_declined', channel: 'sms', status: 'sent', reason: null },
      ]),
    );
  });

  it('staff notices go to people holding the permission; approval outcomes to the submitter only', async () => {
    const t = await setup();
    const owner = await t.signIn(...OWNER, 'Owner');
    const editor = await t.signIn(...EDITOR, 'Editor');
    // R5-NTF-3: staff phones are registered from the staff workspace (`staff: true`); the owner also has a customer-only phone.
    await t.req('POST', '/v1/me/devices', owner, { token: 'ExponentPushToken[owner]', platform: 'ios', staff: true });
    await t.req('POST', '/v1/me/devices', owner, { token: 'ExponentPushToken[owner-personal]', platform: 'ios' });
    await t.req('POST', '/v1/me/devices', editor, { token: 'ExponentPushToken[editor]', platform: 'ios', staff: true });
    // A later customer-side re-register of the same phone keeps it a staff device.
    await t.req('POST', '/v1/me/devices', editor, { token: 'ExponentPushToken[editor]', platform: 'ios' });
    await notify(t.db, { audience: 'staff', permission: 'content.publish', template: 'NTF-12.approval_needed', data: { item: 'HIFU' }, now: t.clock.t });
    await notify(t.db, { audience: 'staff', permission: 'content.draft', template: 'approval_sent_back', data: { item: 'HIFU', reason: 'Price', submitter: await t.idOf(EDITOR[1]) }, now: t.clock.t });
    await dispatchDue(t.db, t.dev.integrations, t.clock.t);
    expect(t.sent('push').map((m) => [m.to, m.data.title])).toEqual([
      ['ExponentPushToken[owner]', 'Approval needed'],
      ['ExponentPushToken[editor]', 'Sent back to you'],
    ]);
    // NTF-11/12 "Staff": the push data carries the staff marker (Android channel "staff", iOS subtitle "Staff").
    for (const m of t.sent('push')) expect(m.data).toMatchObject(STAFF_PUSH);
  });

  it('R5-NTF-3: a staff notice is not sent to a customer-only phone; a customer notice still is; only staff can mark a phone', async () => {
    const t = await setup();
    const owner = await t.signIn(...OWNER, 'Owner');
    const customer = await t.signIn(...CUSTOMER);
    await t.req('POST', '/v1/me/devices', owner, { token: 'ExponentPushToken[owner-personal]', platform: 'ios' });
    // A customer asking for a staff device gets a customer device.
    await t.req('POST', '/v1/me/devices', customer, { token: 'ExponentPushToken[customer]', platform: 'ios', staff: true });
    expect(await t.db.query('SELECT token, staff FROM push_devices ORDER BY token')).toEqual([
      { token: 'ExponentPushToken[customer]', staff: false },
      { token: 'ExponentPushToken[owner-personal]', staff: false },
    ]);
    await notify(t.db, { audience: 'staff', permission: 'content.publish', template: 'NTF-12.approval_needed', data: { item: 'HIFU' }, now: t.clock.t });
    await notify(t.db, { audience: 'customer', customerId: await t.idOf(OWNER[1]), template: 'value_used', data: { label: 'Credit' }, now: t.clock.t });
    await dispatchDue(t.db, t.dev.integrations, t.clock.t);
    expect(t.sent('push').map((m) => [m.to, m.data.title])).toEqual([['ExponentPushToken[owner-personal]', expect.any(String)]]);
    expect(t.sent('push')[0]!.data).not.toHaveProperty('audience');
    expect(await t.deliveries()).toContainEqual({ template: 'NTF-12.approval_needed', channel: 'push', status: 'skipped', reason: 'no_staff_device' });
  });
});

describe('per-channel copy (N-ACC-1, NG-WP-4)', () => {
  it('text, email and push each carry their own board copy', async () => {
    const t = await setup();
    const token = await t.signIn(...CUSTOMER);
    await t.req('POST', '/v1/me/devices', token, { token: 'ExponentPushToken[abc123]', platform: 'ios' });
    const id = await t.idOf(CUSTOMER[1]);
    await t.db.query(`UPDATE customers SET email = 'maria@example.com' WHERE id = $1`, [id]);
    await notify(t.db, { audience: 'customer', customerId: id, template: 'NTF-03.visit_changed', data: { visitId: 'v1', service: '12D HIFU', when: 'Tue 20 Oct, 10:00 am', whenAt: 'Tue 20 Oct at 10:00 am', day: 'Tue 20 Oct', deposit: '1' }, now: t.clock.t });
    await dispatchDue(t.db, t.dev.integrations, t.clock.t);
    expect(t.sent('push')[0]!.data).toMatchObject({ title: 'Your visit moved', body: 'Your visit moved to Tue 20 Oct at 10:00 am. Your deposit carries over.', href: '/visits/v1' });
    expect(t.sent('sms')[0]!.data.text).toBe('Nano Beauty: your visit moved to Tue 20 Oct, 10:00 am. Your deposit carries over. https://app.nanobeautystar.com/visits/v1');
    expect(t.sent('email')[0]!.data).toMatchObject({ subject: 'Your visit moved to Tue 20 Oct', cta: 'View your visit', body: 'Your visit moved to Tue 20 Oct at 10:00 am. Your deposit carries over.' });
  });

  it('a support reply push names the topic, never the reply, and opens that message (ACC-05)', async () => {
    const t = await setup();
    const token = await t.signIn(...CUSTOMER);
    await t.req('POST', '/v1/me/devices', token, { token: 'ExponentPushToken[abc123]', platform: 'ios' });
    await t.req('POST', '/v1/support/questions', token, { topic: 'Laser', channel: 'app', message: 'Can I shave before laser?', idempotencyKey: 'ask-key-0001' });
    const desk = await t.signIn(...OWNER, 'Owner');
    const [q] = await t.db.query<{ id: string }>('SELECT id FROM support_questions');
    const message = 'Yes, shave the day before. Skip waxing for 4 weeks.';
    expect((await t.req('POST', `/v1/staff/inbox/${q!.id}/replies`, desk, { message, channel: 'app', idempotencyKey: 'reply-key-0001' })).statusCode).toBe(200);
    await dispatchDue(t.db, t.dev.integrations, t.clock.t);
    const [n] = await t.db.query<{ id: string }>(`SELECT id::text AS id FROM notifications WHERE template = 'NTF-10.support_reply'`);
    const push = t.sent('push').find((m) => m.template === 'NTF-10.support_reply')!;
    expect(push.data).toMatchObject({ title: 'New reply from Nano Beauty', body: 'Nano Beauty replied to your question about laser. Tap to read.', href: `/account/inbox/${n!.id}` });
    expect(JSON.stringify(push.data)).not.toContain(message);
    // ACC-05 still shows the reply itself.
    expect((await t.req('GET', `/v1/me/inbox/${n!.id}`, token)).json().body).toContain(message);
  });
});

describe('one reminder sender (NOTIF 02, 07)', () => {
  async function visit(t: Awaited<ReturnType<typeof setup>>, hoursAhead: number) {
    await t.db.query(
      `INSERT INTO visits (customer_id, external_ref, source, service_name, starts_at, status, synced_at, first_seen_at) VALUES ($1, 'FR-9', 'fresha_sync', 'HIFU', $2, 'confirmed', $3, $3)`,
      [await t.idOf(CUSTOMER[1]), new Date(t.clock.t + hoursAhead * 3600_000).toISOString(), new Date(t.clock.t).toISOString()],
    );
  }
  const reminders = async (t: Awaited<ReturnType<typeof setup>>) => (await t.db.query(`SELECT 1 FROM notifications WHERE template = 'NTF-02.reminder'`)).length;

  it('while Fresha sends reminders the app queues none', async () => {
    const t = await setup();
    await t.signIn(...CUSTOMER);
    await visit(t, 40);
    expect(await queueReminders(t.db, t.clock.t)).toBe(0);
    expect(await reminders(t)).toBe(0);
  });

  it('when the app sends: one reminder per timing, never twice; switching back to Fresha stops queued ones', async () => {
    const t = await setup();
    const token = await t.signIn(...CUSTOMER);
    await t.req('POST', '/v1/me/devices', token, { token: 'ExponentPushToken[abc123]', platform: 'ios' });
    await t.db.exec(`UPDATE app_settings SET settings = settings || '{"reminderSender": "app"}'::jsonb WHERE id = 1;`);
    await visit(t, 40);
    expect(await queueReminders(t.db, t.clock.t)).toBe(1);
    expect(await queueReminders(t.db, t.clock.t)).toBe(0);
    await dispatchDue(t.db, t.dev.integrations, t.clock.t);
    // NTF-02: the visit's day and time as the title (40 h ahead: not today or tomorrow).
    expect(t.sent('push').map((m) => m.data.title)).toEqual(['Thu 8 Oct at 2:00 am']);
    t.clock.t += 38 * 3600_000; // 2 h before: the 3-hour reminder
    expect(await queueReminders(t.db, t.clock.t)).toBe(1);
    await t.db.exec(`UPDATE app_settings SET settings = settings || '{"reminderSender": "fresha"}'::jsonb WHERE id = 1;`);
    await dispatchDue(t.db, t.dev.integrations, t.clock.t);
    expect(t.sent('push')).toHaveLength(1);
    expect((await t.deliveries()).filter((d) => d.reason === 'fresha_sends_reminders').length).toBeGreaterThan(0);
  });

  it('respects the reminders preference', async () => {
    const t = await setup();
    const token = await t.signIn(...CUSTOMER);
    await t.req('PUT', '/v1/me/preferences', token, { reminders: false, aftercare: true, marketing: false });
    await t.db.exec(`UPDATE app_settings SET settings = settings || '{"reminderSender": "app"}'::jsonb WHERE id = 1;`);
    await visit(t, 40);
    expect(await queueReminders(t.db, t.clock.t)).toBe(0);
  });

  it('R4-ACC-1: reminder words are worked out when it is sent', async () => {
    const t = await setup();
    const token = await t.signIn(...CUSTOMER);
    await t.req('POST', '/v1/me/devices', token, { token: 'ExponentPushToken[abc123]', platform: 'ios' });
    await t.db.exec(`UPDATE app_settings SET settings = settings || '{"reminderSender": "app", "reminderHours": [48], "freeChangeHours": 24}'::jsonb WHERE id = 1;`);
    // Tue 20 Oct 10:30 pm PT (quiet hours); the visit is Thu 22 Oct 10:30 pm PT. All instants in October (D-QA-13).
    t.clock.t = Date.parse('2026-10-21T05:30:00Z');
    await t.db.query(
      `INSERT INTO visits (customer_id, external_ref, source, service_name, starts_at, status, synced_at, first_seen_at) VALUES ($1, 'FR-9', 'fresha_sync', 'HIFU', '2026-10-23T05:30:00Z', 'confirmed', $2, $2)`,
      [await t.idOf(CUSTOMER[1]), new Date(t.clock.t).toISOString()],
    );
    expect(await queueReminders(t.db, t.clock.t)).toBe(1);
    const [row] = await t.db.query<{ data: Record<string, string> }>(`SELECT data FROM notifications WHERE template = 'NTF-02.reminder'`);
    expect(row!.data).toMatchObject({ startsAt: '2026-10-23T05:30:00.000Z', freeEndsAt: '2026-10-22T05:30:00.000Z' });
    expect(row!.data.rel).toBeUndefined();
    await dispatchDue(t.db, t.dev.integrations, t.clock.t);
    expect(t.sent('push')).toHaveLength(0); // held by quiet hours
    // Wed 21 Oct 8:00 am PT: the visit is now tomorrow and free changes end today.
    t.clock.t = Date.parse('2026-10-21T15:00:00Z');
    await dispatchDue(t.db, t.dev.integrations, t.clock.t);
    const [push] = t.sent('push');
    expect(push!.data).toMatchObject({ title: 'Tomorrow at 10:30 pm', body: 'Reminder: HIFU tomorrow at 10:30 pm. Free changes end today at 10:30 pm.' });
  });
});

describe('Fresha read-back triggers (NTF-01, 03, 04)', () => {
  it('a new upcoming booking, a moved one and a cancelled one each notify once', async () => {
    const t = await setup({ sampleFresha: true });
    const token = await t.signIn(...CUSTOMER);
    await t.req('GET', '/v1/visits', token);
    const templates = async () => (await t.db.query<{ template: string }>(`SELECT template FROM notifications WHERE template LIKE 'NTF-0%' ORDER BY id`)).map((r) => r.template);
    // Two upcoming sample bookings; the past one doesn't notify.
    expect(await templates()).toEqual(['NTF-01.booking_confirmed', 'NTF-01.booking_confirmed']);
    const list = t.dev.freshaBookings.get(CUSTOMER[1])!;
    list[0] = { ...list[0]!, startsAt: '2026-10-17T14:30:00-07:00' };
    list[1] = { ...list[1]!, status: 'cancelled' };
    t.clock.t += 60_000;
    await t.req('GET', '/v1/visits', token);
    await t.req('GET', '/v1/visits', token);
    expect(await templates()).toEqual(['NTF-01.booking_confirmed', 'NTF-01.booking_confirmed', 'NTF-03.visit_changed', 'NTF-04.visit_cancelled']);
    // WP-28: house date style in the clinic's time zone, and no double period.
    const [moved] = await t.db.query<{ data: { when: string } }>(`SELECT data FROM notifications WHERE template = 'NTF-03.visit_changed'`);
    expect(moved!.data.when).toBe('Sat 17 Oct, 2:30 pm');
    const [booked] = await t.db.query<{ data: Record<string, string> }>(`SELECT data FROM notifications WHERE template = 'NTF-01.booking_confirmed' LIMIT 1`);
    expect(render('NTF-01.booking_confirmed', booked!.data)!.body).not.toContain('..');
  });
});

describe('house date format (WP-28)', () => {
  it('formats like the app: "Thu 16 Oct, 2:30 pm" in the given zone', () => {
    expect(formatWhen(new Date('2025-10-16T21:30:00Z'), 'America/Vancouver')).toBe('Thu 16 Oct, 2:30 pm');
    expect(formatWhen(new Date('2026-10-16T07:05:00Z'), 'America/Vancouver')).toBe('Fri 16 Oct, 12:05 am');
    expect(formatWhen(new Date('2025-10-16T21:30:00Z'), 'America/Toronto')).toBe('Thu 16 Oct, 5:30 pm');
    expect(formatWhenZoned(new Date('2027-06-24T16:00:00Z'), 'America/Vancouver')).toBe('Thu 24 Jun, 9:00 am PT');
  });
});

describe('marketing push (STF-35 → delivery)', () => {
  it('goes only to devices of people whose latest choice is yes, and waits out quiet hours', async () => {
    const t = await setup();
    const yes = await t.signIn(...CUSTOMER);
    const no = await t.signIn(...OTHER);
    const owner = await t.signIn(...OWNER, 'Owner');
    await t.req('POST', '/v1/me/consents', yes, { terms: true, transactional: true, marketing: true });
    await t.req('POST', '/v1/me/consents', no, { terms: true, transactional: true, marketing: false });
    await t.req('POST', '/v1/me/devices', yes, { token: 'ExponentPushToken[yes]', platform: 'ios' });
    await t.req('POST', '/v1/me/devices', no, { token: 'ExponentPushToken[no]', platform: 'ios' });
    // Scheduled during the day for 11 pm: held by quiet hours, sent in the morning.
    await t.req('POST', '/v1/staff/push', owner, { text: 'Winter glow is back.', opens: '/offers/cmp_halloween', sendAt: new Date(NIGHT).toISOString(), idempotencyKey: 'push-0001' });
    t.clock.t = NIGHT;
    expect(await deliverPushMessages(t.db, t.dev.integrations, t.clock.t)).toBe(0);
    t.clock.t = NIGHT + 10 * 3600_000;
    await deliverPushMessages(t.db, t.dev.integrations, t.clock.t);
    await deliverPushMessages(t.db, t.dev.integrations, t.clock.t);
    expect(t.sent('push').map((m) => m.to)).toEqual(['ExponentPushToken[yes]']);
    expect(await t.db.query('SELECT status, sent_count FROM push_messages')).toEqual([{ status: 'sent', sent_count: 1 }]);
  });
});

describe('stale offer pushes', () => {
  it('a push that couldn’t go out within 12 hours of its time is dropped, not sent late', async () => {
    const t = await setup();
    const yes = await t.signIn(...CUSTOMER);
    const owner = await t.signIn(...OWNER, 'Owner');
    await t.req('POST', '/v1/me/consents', yes, { terms: true, transactional: true, marketing: true });
    await t.req('POST', '/v1/me/devices', yes, { token: 'ExponentPushToken[yes]', platform: 'ios' });
    await t.req('POST', '/v1/staff/push', owner, { text: 'Winter glow is back.', opens: '/offers/cmp_halloween', sendAt: null, idempotencyKey: 'push-0002' });
    t.clock.t += 13 * 3600_000;
    await deliverPushMessages(t.db, t.dev.integrations, t.clock.t + 10 * 3600_000);
    expect(t.sent('push')).toHaveLength(0);
    expect(await t.db.query('SELECT status FROM push_messages')).toEqual([{ status: 'cancelled' }]);
  });

  it('STF-35 sent: a phone whose send failed is tried again on the next run; after 12 hours it is dropped', async () => {
    const t = await setup();
    const a = await t.signIn(...CUSTOMER);
    const b = await t.signIn(...OTHER);
    const owner = await t.signIn(...OWNER, 'Owner');
    for (const [token, push] of [[a, 'ExponentPushToken[a]'], [b, 'ExponentPushToken[b]']] as const) {
      await t.req('POST', '/v1/me/consents', token, { terms: true, transactional: true, marketing: true });
      await t.req('POST', '/v1/me/devices', token, { token: push, platform: 'ios' });
    }
    const real = t.dev.integrations.messages.send;
    const offline = new Set(['ExponentPushToken[b]']);
    t.dev.integrations.messages.send = async (m) => {
      if (offline.has(m.to)) throw new Error('offline');
      return real(m);
    };
    const view = async () => (await t.req('GET', '/v1/staff/push', owner)).json().messages[0];
    await t.req('POST', '/v1/staff/push', owner, { text: 'Winter glow is back.', opens: '/offers/cmp_halloween', sendAt: null, idempotencyKey: 'push-0003' });
    await deliverPushMessages(t.db, t.dev.integrations, t.clock.t);
    expect(await view()).toMatchObject({ status: 'sent', sentCount: 1, retrying: 1 });
    // Still offline on the next run: kept for later, not counted.
    await deliverPushMessages(t.db, t.dev.integrations, t.clock.t + 60_000);
    expect(await view()).toMatchObject({ sentCount: 1, retrying: 1 });
    offline.clear();
    await deliverPushMessages(t.db, t.dev.integrations, t.clock.t + 120_000);
    expect(await view()).toMatchObject({ sentCount: 2, retrying: 0 });
    expect(t.sent('push').map((m) => m.to)).toEqual(['ExponentPushToken[a]', 'ExponentPushToken[b]']);

    // A second offer whose phone stays offline: dropped 12 hours after its time, never sent late.
    offline.add('ExponentPushToken[b]');
    await t.req('POST', '/v1/staff/push', owner, { text: 'Spring glow.', opens: '/offers/cmp_halloween', sendAt: null, idempotencyKey: 'push-0004' });
    await deliverPushMessages(t.db, t.dev.integrations, t.clock.t);
    const second = async () => (await t.req('GET', '/v1/staff/push', owner)).json().messages.find((m: { text: string }) => m.text === 'Spring glow.');
    expect(await second()).toMatchObject({ sentCount: 1, retrying: 1 });
    offline.clear();
    await deliverPushMessages(t.db, t.dev.integrations, t.clock.t + 13 * 3600_000);
    expect(await second()).toMatchObject({ sentCount: 1, retrying: 0 });
    expect(t.sent('push').filter((m) => m.data.body === 'Spring glow.').map((m) => m.to)).toEqual(['ExponentPushToken[a]']);
  });
});

describe('devices and analytics consent', () => {
  it('a device token moves to whoever signs in on it; removal is per owner', async () => {
    const t = await setup();
    const a = await t.signIn(...CUSTOMER);
    const b = await t.signIn(...OTHER);
    const body = { token: 'ExponentPushToken[shared]', platform: 'ios' };
    await t.req('POST', '/v1/me/devices', a, body);
    await t.req('POST', '/v1/me/devices', b, body);
    const [row] = await t.db.query<{ customer_id: string }>('SELECT customer_id FROM push_devices');
    expect(row!.customer_id).toBe(await t.idOf(OTHER[1]));
    await t.req('POST', '/v1/me/devices/remove', a, { token: body.token });
    expect(await t.db.query('SELECT 1 FROM push_devices')).toHaveLength(1);
    await t.req('POST', '/v1/me/devices/remove', b, { token: body.token });
    expect(await t.db.query('SELECT 1 FROM push_devices')).toHaveLength(0);
  });

  it('usage analytics is an opt-in consent, recorded append-only and only on change', async () => {
    const t = await setup();
    const token = await t.signIn(...CUSTOMER);
    await t.req('PUT', '/v1/me/consents/analytics', token, { granted: true });
    await t.req('PUT', '/v1/me/consents/analytics', token, { granted: true });
    const me = (await t.req('GET', '/v1/me', token)).json();
    expect(me.consents.find((c: { purpose: string }) => c.purpose === 'analytics')).toMatchObject({ granted: true, version: 'usage-v1' });
    expect(await t.db.query(`SELECT 1 FROM consents WHERE purpose = 'analytics'`)).toHaveLength(1);
  });
});

describe('D33 gate and telemetry', () => {
  it('a stored in-app mode without a selected booking provider is served as hand-off, and staff can’t switch it on', async () => {
    const t = await setup();
    await t.db.exec(`UPDATE app_settings SET settings = settings || '{"bookingMode": "inapp"}'::jsonb WHERE id = 1;`);
    expect((await t.req('GET', '/v1/settings')).json().settings.bookingMode).toBe('handoff');
    expect(t.dev.integrations.booking.selected()).toBeNull();
  });

  it('redacts contact details, codes and tokens but keeps record IDs and dates', () => {
    const text =
      'User +1 604 555 0123 / (604) 555-0199 / maria@example.com sent code 123456 and gift ABCDEFGHJK23 with Bearer abc.def token Zm9vYmFyYmF6cXV4cXV1eHF1dXhxdXV4cXV1eA at 2026-10-07 for 3f2c1b8e-1a2b-4c3d-8e9f-0123456789ab';
    expect(redactText(text)).toBe('User [phone] / [phone] / [email] sent code [code] and gift [code] with Bearer [redacted] token [token] at 2026-10-07 for 3f2c1b8e-1a2b-4c3d-8e9f-0123456789ab');
  });
});
