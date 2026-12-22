import {
  ETRANSFER_REFERENCE,
  etransferStartSchema,
  methodsResponseSchema,
  orderSchema,
  otpVerifyResponseSchema,
  prepayStatusSchema,
  staffEtransferListSchema,
  staffEtransferSchema,
  staffSummarySchema,
} from '@nano/contracts';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildApp } from '../app';
import { openDb } from '../db';
import { createDevIntegrations } from '../integrations';
import { migrate } from '../migrate';
import { render } from '../notifications/templates';
import { onboard, packPrepayDefaults } from '../testOnboard';
import { ETRANSFER_ALPHABET, etransferRefs, expireEtransfers } from './etransfer';

let close: (() => Promise<unknown>) | undefined;
afterEach(async () => {
  vi.restoreAllMocks();
  await close?.();
  close = undefined;
});

const MARIA = ['6045550123', '+16045550123'] as const;
const LEILA = ['6045550124', '+16045550124'] as const;
const FARAH = ['6045550140', '+16045550140'] as const; // Front desk
const OLIVIA = ['6045550141', '+16045550141'] as const; // Owner
const EDDIE = ['6045550142', '+16045550142'] as const; // Editor
const HOUR = 3600_000;
const DAY = 24 * HOUR;

async function setup() {
  const db = await openDb(process.env.TEST_DATABASE_URL);
  await migrate(db);
  await packPrepayDefaults(db);
  await db.exec(
    'TRUNCATE balance_help_cases, ledger_entries, wallet_instruments, refunds, provider_events, payment_attempts, orders, privacy_requests, customer_preferences, notifications, visit_requests, booking_handoffs, visits, audit_entries, staff_roles, consents, used_refresh_tokens, sessions, auth_locks, otp_challenges, support_questions, promo_redemptions, legacy_match_cases, customers CASCADE;',
  );
  await db.exec(`UPDATE app_settings SET settings = jsonb_set(settings, '{bookingMode}', '"handoff"') WHERE id = 1;`);
  const clock = { t: Date.parse('2026-10-08T21:20:00Z') };
  const dev = createDevIntegrations({ now: () => clock.t, freshaBookingUrl: 'https://www.fresha.com/book-now/nano-beauty' });
  const app = buildApp({ config: { NODE_ENV: 'test', LOG_LEVEL: 'silent' }, db, integrations: dev.integrations, auth: { now: () => clock.t, devOtpSink: dev.otpSink } });
  close = () => app.close();
  const req = (method: 'GET' | 'POST', url: string, token?: string, payload?: object) =>
    app.inject({ method, url, ...(payload ? { payload } : {}), headers: token ? { authorization: `Bearer ${token}` } : {} });
  async function signIn([phone, e164]: readonly [string, string], { name, role }: { name?: [string, string]; role?: string } = {}) {
    clock.t += 31_000;
    const { challengeId } = (await req('POST', '/v1/auth/otp/start', undefined, { phone })).json();
    const token = otpVerifyResponseSchema.parse((await req('POST', '/v1/auth/otp/verify', undefined, { challengeId, code: dev.otpSink.get(e164)! })).json()).accessToken;
    if (name) await db.query('UPDATE customers SET first_name = $2, last_name = $3 WHERE phone_e164 = $1', [e164, name[0], name[1]]);
    await onboard(db, e164);
    if (role) await db.query(`INSERT INTO staff_roles (customer_id, role) SELECT id, $2 FROM customers WHERE phone_e164 = $1`, [e164, role]);
    return token;
  }
  const setPrepay = async ({ enabled = true, etEnabled = true, email = 'payments@nanobeauty.ca' as string | null, gate = 'confirm', expireDays = 3 } = {}) =>
    db.query(`UPDATE app_settings SET settings = jsonb_set(settings, '{prepay}', (settings->'prepay') || $1::jsonb) WHERE id = 1`, [
      JSON.stringify({ enabled, etransfer: { enabled: etEnabled, email, gate, expireDays } }),
    ]);
  let keys = 0;
  const depositOrder = async (token: string) => orderSchema.parse((await req('POST', '/v1/prepay/orders', token, { serviceId: 'svc_hifu', idempotencyKey: `deposit-key-${++keys}` })).json());
  const start = (token: string, orderId: string) => req('POST', `/v1/prepay/orders/${orderId}/etransfer`, token, {});
  const sent = (token: string, reference: string) => req('POST', `/v1/prepay/etransfer/${reference}/sent`, token, {});
  const confirm = (token: string, reference: string, amountReceivedCAD: number) => req('POST', `/v1/staff/etransfers/${reference}/confirm`, token, { amountReceivedCAD });
  const notReceived = (token: string, reference: string) => req('POST', `/v1/staff/etransfers/${reference}/not-received`, token, {});
  const status = async (token: string) => prepayStatusSchema.parse((await req('GET', '/v1/prepay/status', token)).json());
  const handoff = (token: string) => req('POST', '/v1/bookings/handoffs', token, { items: [{ serviceId: 'svc_hifu' }], idempotencyKey: `handoff-${++keys}` });
  const count = async (sql: string, params: unknown[] = []) => Number((await db.query<{ n: string }>(sql, params))[0]!.n);
  const deposits = () => count(`SELECT count(*)::text AS n FROM wallet_instruments WHERE kind = 'deposit'`);
  const notes = (template: string) => db.query<{ audience: string; permission: string | null; customer_id: string | null; data: Record<string, string> }>('SELECT audience, permission, customer_id, data FROM notifications WHERE template = $1', [template]);
  const audits = (reference: string) => db.query<{ field: string; old_value: string | null; new_value: string; reason: string; actor_id: string }>('SELECT field, old_value, new_value, reason, actor_id FROM audit_entries WHERE item = $1 ORDER BY at, id', [`etransfer:${reference}`]);
  /** Maria with a deposit order and an e-Transfer code; `send` marks it sent. */
  async function mariaCode({ send = false } = {}) {
    const token = await signIn(MARIA, { name: ['Maria', 'Chen'] });
    const o = await depositOrder(token);
    const et = etransferStartSchema.parse((await start(token, o.id)).json());
    if (send) expect((await sent(token, et.reference)).statusCode).toBe(200);
    return { token, order: o, reference: et.reference, et };
  }
  const staff = async () => ({ farah: await signIn(FARAH, { name: ['Farah', 'K'], role: 'Front desk' }), olivia: await signIn(OLIVIA, { name: ['Olivia', 'P'], role: 'Owner' }), eddie: await signIn(EDDIE, { role: 'Editor' }) });
  return { db, clock, req, signIn, setPrepay, depositOrder, start, sent, confirm, notReceived, status, handoff, count, deposits, notes, audits, mariaCode, staff };
}

describe('e-Transfer reference (D-QA-47)', () => {
  it('is NB- + 4 characters from the unambiguous alphabet, and spread out', () => {
    const codes = Array.from({ length: 3000 }, () => etransferRefs.next());
    for (const c of codes) {
      expect(c).toMatch(ETRANSFER_REFERENCE);
      expect([...c.slice(3)].every((ch) => ETRANSFER_ALPHABET.includes(ch))).toBe(true);
    }
    expect(ETRANSFER_ALPHABET).not.toMatch(/[01OIL]/);
    // 31^4 ≈ 923k codes: 3000 draws repeat only a handful of times.
    expect(new Set(codes).size).toBeGreaterThan(2980);
  });

  it('retries on a code already taken (seeded duplicate) and returns a fresh one', async () => {
    const t = await setup();
    await t.setPrepay();
    const leila = await t.signIn(LEILA);
    const lo = await t.depositOrder(leila);
    vi.spyOn(etransferRefs, 'next').mockReturnValueOnce('NB-7K4Q');
    expect(etransferStartSchema.parse((await t.start(leila, lo.id)).json()).reference).toBe('NB-7K4Q');
    const maria = await t.signIn(MARIA);
    const mo = await t.depositOrder(maria);
    vi.spyOn(etransferRefs, 'next').mockReturnValueOnce('NB-7K4Q').mockReturnValueOnce('NB-7K4Q').mockReturnValueOnce('NB-3P9X');
    expect(etransferStartSchema.parse((await t.start(maria, mo.id)).json()).reference).toBe('NB-3P9X');
  });
});

describe('customer: PAY-10 / PAY-11', () => {
  it('PAY-01 lists e-Transfer for a deposit only when it is on with an email', async () => {
    const t = await setup();
    await t.setPrepay();
    const token = await t.signIn(MARIA);
    const o = await t.depositOrder(token);
    const methods = async () => methodsResponseSchema.parse((await t.req('GET', `/v1/orders/${o.id}/methods`, token)).json()).methods.map((m) => m.method);
    expect(await methods()).toContain('etransfer');
    await t.setPrepay({ email: null });
    expect(await methods()).not.toContain('etransfer');
  });

  it('gives amount, email and a code; idempotent; refused when e-Transfer is off, has no email, or prepay is off', async () => {
    const t = await setup();
    await t.setPrepay();
    const { token, order, et } = await t.mariaCode();
    expect(et).toEqual({ reference: et.reference, amountCAD: 50, email: 'payments@nanobeauty.ca', autodeposit: true, plan: 'deposit' });
    expect(etransferStartSchema.parse((await t.start(token, order.id)).json())).toEqual(et);
    expect(await t.count(`SELECT count(*)::text AS n FROM payment_attempts WHERE method = 'etransfer'`)).toBe(1);
    // A code only: still needs payment, and PAY-10 can be shown again from the status.
    expect(await t.status(token)).toMatchObject({ state: 'needs_payment', etransfer: { reference: et.reference, status: 'awaiting' } });
    await t.setPrepay({ etEnabled: false });
    expect((await t.start(token, order.id)).json().error.code).toBe('ETRANSFER_OFF');
    await t.setPrepay({ email: null });
    expect((await t.start(token, order.id)).json().error.code).toBe('ETRANSFER_OFF');
    await t.setPrepay({ enabled: false });
    expect((await t.start(token, order.id)).json().error.code).toBe('PREPAY_OFF');
  });

  it('"I\'ve sent it" never pays: pending, gate closed (confirm), no deposit; NTF-16 to Front desk + Owner once', async () => {
    const t = await setup();
    await t.setPrepay();
    const { token, reference, order } = await t.mariaCode({ send: true });
    expect((await t.sent(token, reference)).statusCode).toBe(200); // repeat tap
    expect(await t.status(token)).toMatchObject({ state: 'etransfer_pending', etransfer: { reference, status: 'sent' } });
    expect(await t.deposits()).toBe(0);
    expect((await t.handoff(token)).json().error.code).toBe('PREPAY_REQUIRED');
    const ntf = await t.notes('NTF-16.etransfer_to_confirm');
    expect(ntf).toEqual([{ audience: 'staff', permission: 'prepay.etransfer.confirm', customer_id: null, data: { name: 'Maria Chen', amount: '$50.00', reference } }]);
    expect(render('NTF-16.etransfer_to_confirm', ntf[0]!.data)).toEqual({ title: 'e-Transfer to confirm', body: `New e-Transfer to confirm: Maria Chen · $50.00 · ${reference}`, href: `/staff/etransfers/${reference}` });
    // Gate `none` opens the hand-off right after "sent" (PREPAY 05), still without a deposit.
    await t.setPrepay({ gate: 'none' });
    expect((await t.handoff(token)).statusCode).toBe(200);
    // While it's on its way, a second payment is refused rather than risk paying twice.
    const card = await t.req('POST', `/v1/orders/${order.id}/attempts`, token, { method: 'card', idempotencyKey: 'card-key-1' });
    expect(card.json().error.code).toBe('ETRANSFER_PENDING');
  });

  it('a code never sent is dropped when the customer pays another way', async () => {
    const t = await setup();
    await t.setPrepay();
    const { token, order, reference } = await t.mariaCode();
    const card = await t.req('POST', `/v1/orders/${order.id}/attempts`, token, { method: 'card', idempotencyKey: 'card-key-1' });
    expect(card.statusCode).toBe(200);
    expect((await t.db.query<{ status: string }>(`SELECT status FROM payment_attempts WHERE provider_ref = $1`, [reference]))[0]!.status).toBe('cancelled');
  });

  it("a customer can't use another customer's order or code", async () => {
    const t = await setup();
    await t.setPrepay();
    const { order, reference } = await t.mariaCode();
    const leila = await t.signIn(LEILA);
    expect((await t.start(leila, order.id)).statusCode).toBe(404);
    expect((await t.sent(leila, reference)).statusCode).toBe(404);
    expect(await t.count(`SELECT count(*)::text AS n FROM payment_attempts WHERE status = 'processing'`)).toBe(0);
  });
});

describe('staff: STF-43 / STF-44', () => {
  it('Editors (and customers) get 403 on every staff e-Transfer route', async () => {
    const t = await setup();
    await t.setPrepay();
    const { token: maria, reference } = await t.mariaCode({ send: true });
    const { eddie } = await t.staff();
    for (const who of [eddie, maria]) {
      for (const r of [
        await t.req('GET', '/v1/staff/etransfers?view=pending', who),
        await t.req('GET', `/v1/staff/etransfers/${reference}`, who),
        await t.confirm(who, reference, 50),
        await t.notReceived(who, reference),
      ]) {
        expect(r.statusCode).toBe(403);
        expect(r.json().error.missingPermission).toBe('prepay.etransfer.confirm');
      }
    }
    expect(await t.deposits()).toBe(0);
  });

  it('confirm the exact amount: paid, one deposit, NTF-13, audit; a second confirm changes nothing', async () => {
    const t = await setup();
    await t.setPrepay();
    const { token, reference } = await t.mariaCode({ send: true });
    const { farah } = await t.staff();
    const res = await t.confirm(farah, reference, 50);
    expect(staffEtransferSchema.parse(res.json())).toMatchObject({ reference, state: 'confirmed', status: 'received', amountReceivedCAD: 50, confirmedBy: 'Farah', customer: { name: 'Maria Chen', phone: '(604) 555-0123', phoneE164: MARIA[1] } });
    const s = await t.status(token);
    expect(s).toMatchObject({ state: 'paid', deposit: { status: 'unused', method: 'etransfer', reference, amountCAD: 50 } });
    expect((await t.handoff(token)).statusCode).toBe(200);
    expect(await t.deposits()).toBe(1);
    const ntf = await t.notes('NTF-13.etransfer_received');
    expect(ntf).toHaveLength(1);
    // NF-78: with cents, like the other money in messages.
    expect(render('NTF-13.etransfer_received', ntf[0]!.data)?.body).toBe(`We’ve received your $50.00 e-Transfer (${reference}). You can book your time in Fresha now.`);
    expect((await t.confirm(farah, reference, 50)).json()).toMatchObject({ state: 'confirmed' });
    expect(await t.deposits()).toBe(1);
    expect(await t.notes('NTF-13.etransfer_received')).toHaveLength(1);
    const audit = await t.audits(reference);
    expect(audit).toHaveLength(1);
    expect(audit[0]).toMatchObject({ field: 'status', old_value: 'processing', new_value: 'succeeded', reason: 'Received $50.00 for the $50.00 deposit' });
  });

  it('a short amount is a mismatch: deposit unpaid, gate closed; the full amount later pays (D-QA-48)', async () => {
    const t = await setup();
    await t.setPrepay();
    const { token, reference } = await t.mariaCode({ send: true });
    const { farah, olivia } = await t.staff();
    expect((await t.confirm(farah, reference, 40)).json()).toMatchObject({ state: 'mismatch', status: 'sent', amountCAD: 50, amountReceivedCAD: 40 });
    expect((await t.status(token)).state).toBe('etransfer_pending');
    expect(await t.deposits()).toBe(0);
    expect((await t.handoff(token)).json().error.code).toBe('PREPAY_REQUIRED');
    expect(await t.notes('NTF-13.etransfer_received')).toHaveLength(0);
    expect((await t.confirm(olivia, reference, 50)).json()).toMatchObject({ state: 'confirmed', confirmedBy: 'Olivia' });
    expect((await t.status(token)).state).toBe('paid');
    expect(await t.deposits()).toBe(1);
    expect((await t.audits(reference)).map((a) => [a.field, a.new_value])).toEqual([
      ['amount_received', '$40.00'],
      ['status', 'succeeded'],
    ]);
  });

  it('not received: declined, NTF-14 once, audit; it can be paid another way after', async () => {
    const t = await setup();
    await t.setPrepay();
    const { token, reference, order } = await t.mariaCode({ send: true });
    const { farah } = await t.staff();
    expect((await t.notReceived(farah, reference)).json()).toMatchObject({ state: 'notreceived', status: 'not_received' });
    expect((await t.notReceived(farah, reference)).statusCode).toBe(200);
    expect(await t.status(token)).toMatchObject({ state: 'etransfer_not_received' });
    const ntf = await t.notes('NTF-14.etransfer_not_received');
    expect(ntf).toHaveLength(1);
    expect(render('NTF-14.etransfer_not_received', ntf[0]!.data)?.body).toBe(`We haven’t received your e-Transfer for ${reference}. Check your bank app, or pay another way in the app.`);
    expect(await t.audits(reference)).toHaveLength(1);
    expect((await t.sent(token, reference)).statusCode).toBe(409);
    expect((await t.req('POST', `/v1/orders/${order.id}/attempts`, token, { method: 'card', idempotencyKey: 'card-key-1' })).statusCode).toBe(200);
  });

  it('queue views oldest first with counts, overdue after 24 h; STF-01 summary for Front desk/Owner only', async () => {
    const t = await setup();
    await t.setPrepay({ expireDays: 5 });
    const emma = await t.signIn(['6045550125', '+16045550125'], { name: ['Emma', 'Wilson'] });
    const eo = await t.depositOrder(emma);
    const emmaRef = etransferStartSchema.parse((await t.start(emma, eo.id)).json()).reference;
    await t.sent(emma, emmaRef);
    const emmaSent = t.clock.t;
    t.clock.t += 3 * HOUR;
    const { reference: mariaRef } = await t.mariaCode({ send: true });
    const leila = await t.signIn(LEILA); // code shown, not sent: not in the queue
    await t.start(leila, (await t.depositOrder(leila)).id);
    // Staff sign in shortly before the boundary (access tokens are short-lived); then exactly 24 h after Emma sent.
    t.clock.t = emmaSent + DAY - 5 * 60_000;
    const { farah, eddie } = await t.staff();
    const list = async (view: string) => staffEtransferListSchema.parse((await t.req('GET', `/v1/staff/etransfers?view=${view}`, farah)).json());
    t.clock.t = emmaSent + DAY;
    let pending = await list('pending');
    expect(pending.rows.map((r) => r.reference)).toEqual([emmaRef, mariaRef]);
    expect(pending.rows.map((r) => r.overdue)).toEqual([false, false]);
    expect(pending.counts).toEqual({ pending: 2, confirmed: 0, notreceived: 0, overdue: 0 });
    t.clock.t += 1000;
    pending = await list('pending');
    expect(pending.rows.map((r) => r.overdue)).toEqual([true, false]);
    expect(pending.counts.overdue).toBe(1);
    expect(staffSummarySchema.parse((await t.req('GET', '/v1/staff/summary', farah)).json()).etransfers).toEqual({ pending: 2, overdue: 1 });
    expect(staffSummarySchema.parse((await t.req('GET', '/v1/staff/summary', eddie)).json()).etransfers).toBeNull();
    await t.confirm(farah, mariaRef, 50);
    await t.notReceived(farah, emmaRef);
    expect((await list('pending')).rows).toEqual([]);
    expect((await list('confirmed')).rows.map((r) => r.reference)).toEqual([mariaRef]);
    const nr = await list('notreceived');
    expect(nr.rows.map((r) => r.reference)).toEqual([emmaRef]);
    // NF-66: who marked it and when (STF-43 c02 "by Farah · 2:41 pm").
    expect(nr.rows[0]).toMatchObject({ markedBy: 'Farah', markedAt: new Date(t.clock.t).toISOString() });
    expect(nr.counts).toEqual({ pending: 0, confirmed: 1, notreceived: 1, overdue: 0 });
    expect((await t.req('GET', '/v1/staff/etransfers/NB-2222', farah)).statusCode).toBe(404);
  });
});

describe('expiry job', () => {
  it('cancels open e-Transfers expireDays after sending (not a moment before) with NTF-14 once', async () => {
    const t = await setup();
    await t.setPrepay({ expireDays: 3 });
    const { token, reference } = await t.mariaCode({ send: true });
    const sentAt = t.clock.t;
    expect(await expireEtransfers(t.db, sentAt + 3 * DAY - 1)).toEqual([]);
    expect((await t.status(token)).state).toBe('etransfer_pending');
    expect(await expireEtransfers(t.db, sentAt + 3 * DAY)).toEqual([reference]);
    expect(await expireEtransfers(t.db, sentAt + 4 * DAY)).toEqual([]);
    t.clock.t = sentAt + 4 * DAY;
    expect(await t.status(await t.signIn(MARIA))).toMatchObject({ state: 'etransfer_not_received', etransfer: { status: 'expired' } });
    expect(await t.notes('NTF-14.etransfer_not_received')).toHaveLength(1);
    expect(await t.deposits()).toBe(0);
  });

  it('NF-86: a late "Mark as received" on an expired e-Transfer still becomes value (deposit, paid, NTF-13)', async () => {
    const t = await setup();
    await t.setPrepay({ expireDays: 3 });
    const { reference } = await t.mariaCode({ send: true });
    const sentAt = t.clock.t;
    expect(await expireEtransfers(t.db, sentAt + 3 * DAY)).toEqual([reference]);
    const [ntf14] = await t.notes('NTF-14.etransfer_not_received');
    expect(ntf14!.data.expired).toBe('1');
    expect(render('NTF-14.etransfer_not_received', ntf14!.data)?.title).toBe('We haven’t matched your e-Transfer yet');
    t.clock.t = sentAt + 4 * DAY;
    const { farah } = await t.staff();
    expect((await t.confirm(farah, reference, 50)).json()).toMatchObject({ reference, state: 'confirmed' });
    expect((await t.status(await t.signIn(MARIA))).state).toBe('paid');
    expect(await t.deposits()).toBe(1);
    expect(await t.notes('NTF-13.etransfer_received')).toHaveLength(1);
    expect((await t.audits(reference)).map((a) => [a.old_value, a.new_value])).toEqual([['cancelled', 'succeeded']]);
  });

  it('NF-89: closedByExpiry is true only for a request the expiry job closed, not for a code dropped for another method or code', async () => {
    const t = await setup();
    await t.setPrepay({ expireDays: 3 });
    const { token, order, reference: expired } = await t.mariaCode({ send: true });
    expect(await expireEtransfers(t.db, t.clock.t + 3 * DAY)).toEqual([expired]);
    // A new code on the same order, never sent: dropped when Maria switches to a card.
    const switched = etransferStartSchema.parse((await t.start(token, order.id)).json()).reference;
    expect((await t.req('POST', `/v1/orders/${order.id}/attempts`, token, { method: 'card', idempotencyKey: 'card-key-1' })).statusCode).toBe(200);
    // Leila: the first code is marked not received, then confirmed late, which drops her second code.
    const leila = await t.signIn(LEILA, { name: ['Leila', 'Karimi'] });
    const lo = await t.depositOrder(leila);
    const first = etransferStartSchema.parse((await t.start(leila, lo.id)).json()).reference;
    await t.sent(leila, first);
    const { farah } = await t.staff();
    expect((await t.notReceived(farah, first)).json()).toMatchObject({ status: 'not_received', closedByExpiry: false });
    const second = etransferStartSchema.parse((await t.start(leila, lo.id)).json()).reference;
    expect((await t.confirm(farah, first, 50)).json()).toMatchObject({ state: 'confirmed', closedByExpiry: false });
    const view = async (ref: string) => staffEtransferSchema.parse((await t.req('GET', `/v1/staff/etransfers/${ref}`, farah)).json());
    expect(await view(expired)).toMatchObject({ status: 'expired', state: 'notreceived', closedByExpiry: true });
    for (const dropped of [switched, second]) expect(await view(dropped)).toMatchObject({ status: 'expired', state: 'notreceived', closedByExpiry: false });
    const list = staffEtransferListSchema.parse((await t.req('GET', '/v1/staff/etransfers?view=notreceived', farah)).json());
    expect(list.rows.filter((r) => r.closedByExpiry).map((r) => r.reference)).toEqual([expired]);
    // D-QA-48 on a closed request: a short amount is recorded, pays nothing and leaves it closed; the full amount pays.
    expect((await t.confirm(farah, expired, 40)).json()).toMatchObject({ state: 'notreceived', amountReceivedCAD: 40, closedByExpiry: true });
    expect((await t.confirm(farah, expired, 50)).json()).toMatchObject({ state: 'confirmed', closedByExpiry: false });
  });
});
