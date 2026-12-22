import {
  attemptSchema,
  customerProfileSchema,
  depositApplyResultSchema,
  depositRefundResultSchema,
  etransferStartSchema,
  historyResponseSchema,
  orderSchema,
  otpVerifyResponseSchema,
  prepayStatusSchema,
  receiptSchema,
  walletDepositsSchema,
} from '@nano/contracts';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildApp } from '../app';
import { openDb } from '../db';
import { createDevIntegrations } from '../integrations';
import { migrate } from '../migrate';
import { dispatchDue } from '../notifications/dispatch';
import { render } from '../notifications/templates';
import { onboard, packPrepayDefaults } from '../testOnboard';
import { remindUnbookedDeposits } from './deposits';

// NANO-16 phase 5: STF-25 kind=deposit (apply + 10-minute undo), deposit refunds (Owner and Front desk, D-QA-53),
// WAL-14 / WAL-01 / WAL-06 data and the STF-27 Deposits section.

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
const MINUTE = 60_000;

async function setup() {
  const db = await openDb(process.env.TEST_DATABASE_URL);
  await migrate(db);
  await packPrepayDefaults(db);
  await db.exec(
    'TRUNCATE balance_help_cases, ledger_entries, wallet_instruments, refunds, provider_events, payment_attempts, orders, privacy_requests, customer_preferences, notifications, visit_requests, booking_handoffs, visits, audit_entries, staff_roles, consents, used_refresh_tokens, sessions, auth_locks, otp_challenges, support_questions, promo_redemptions, legacy_match_cases, customers CASCADE;',
  );
  await db.query(`UPDATE app_settings SET settings = jsonb_set(settings, '{paymentMethods}', $1::jsonb) WHERE id = 1`, [
    JSON.stringify({ card: true, applePay: true, googlePay: true, klarna: true, affirm: true }),
  ]);
  await db.exec(`UPDATE app_settings SET settings = jsonb_set(settings, '{bookingMode}', '"handoff"') WHERE id = 1;`);
  await db.query(`UPDATE app_settings SET settings = jsonb_set(settings, '{prepay}', (settings->'prepay') || $1::jsonb) WHERE id = 1`, [
    JSON.stringify({ enabled: true, etransfer: { enabled: true, email: 'payments@nanobeauty.ca', gate: 'confirm', expireDays: 3 } }),
  ]);
  const clock = { t: Date.parse('2026-09-10T21:14:00Z') };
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
  let keys = 0;
  const key = () => `test-key-${++keys}`;
  const depositOrder = async (token: string) => orderSchema.parse((await req('POST', '/v1/prepay/orders', token, { serviceId: 'svc_hifu', idempotencyKey: key() })).json());
  /** A card-paid deposit; returns the deposit instrument id. */
  async function cardDeposit(token: string) {
    const o = await depositOrder(token);
    const a = attemptSchema.parse((await req('POST', `/v1/orders/${o.id}/attempts`, token, { method: 'card', idempotencyKey: key() })).json());
    expect((await req('POST', `/v1/payments/attempts/${a.id}/confirm`, token, { paymentToken: 'tok_visa' })).json()).toMatchObject({ status: 'succeeded' });
    return (await mine(token)).deposits[0]!.id;
  }
  /** An e-Transfer deposit confirmed by the front desk. */
  async function etransferDeposit(token: string, desk: string) {
    const o = await depositOrder(token);
    const { reference } = etransferStartSchema.parse((await req('POST', `/v1/prepay/orders/${o.id}/etransfer`, token, {})).json());
    expect((await req('POST', `/v1/prepay/etransfer/${reference}/sent`, token, {})).statusCode).toBe(200);
    expect((await req('POST', `/v1/staff/etransfers/${reference}/confirm`, desk, { amountReceivedCAD: 50 })).statusCode).toBe(200);
    return (await mine(token)).deposits[0]!.id;
  }
  const mine = async (token: string) => walletDepositsSchema.parse((await req('GET', '/v1/wallet/deposits', token)).json());
  const apply = (token: string, id: string, k = key()) => req('POST', `/v1/staff/deposits/${id}/apply`, token, { idempotencyKey: k });
  const undo = (token: string, id: string) => req('POST', `/v1/staff/deposits/${id}/undo`, token, {});
  const refund = (token: string, id: string, body: { note?: string; idempotencyKey?: string } = {}) => req('POST', `/v1/staff/deposits/${id}/refund`, token, { idempotencyKey: key(), ...body });
  const count = async (sql: string, params: unknown[] = []) => Number((await db.query<{ n: string }>(sql, params))[0]!.n);
  const staff = async () => ({
    farah: await signIn(FARAH, { name: ['Farah', 'K'], role: 'Front desk' }),
    olivia: await signIn(OLIVIA, { name: ['Olivia', 'P'], role: 'Owner' }),
    eddie: await signIn(EDDIE, { role: 'Editor' }),
  });
  const customerId = async (e164: string) => (await db.query<{ id: string }>('SELECT id FROM customers WHERE phone_e164 = $1', [e164]))[0]!.id;
  return { db, dev, clock, req, signIn, key, depositOrder, cardDeposit, etransferDeposit, mine, apply, undo, refund, count, staff, customerId };
}

describe('STF-25 kind=deposit: apply at the visit (PREPAY 08)', () => {
  it('apply → ledger redeem, Applied, RED- reference, customer notified, audit; a retry changes nothing; the gate closes', async () => {
    const t = await setup();
    const maria = await t.signIn(MARIA, { name: ['Maria', 'Chen'] });
    const { farah } = await t.staff();
    const id = await t.cardDeposit(maria);
    expect((await t.mine(maria)).deposits[0]).toMatchObject({ status: 'unused', amountCAD: 50, methodLabel: 'Visa •••• 4242', serviceLabel: '12D HIFU' });
    const k = t.key();
    const r = depositApplyResultSchema.parse((await t.apply(farah, id, k)).json());
    expect(r.reference).toMatch(/^RED-\d{4,}$/);
    expect(r).toMatchObject({ notified: true, deposit: { status: 'applied' } });
    expect(Date.parse(r.undoUntil) - Date.parse(r.asOf)).toBe(10 * MINUTE);
    const lines = await t.db.query<{ kind: string; amount_cents: number }>(`SELECT kind, amount_cents FROM ledger_entries WHERE instrument_id = $1 ORDER BY id`, [id]);
    expect(lines).toEqual([
      { kind: 'purchase', amount_cents: 5000 },
      { kind: 'redeem', amount_cents: -5000 },
    ]);
    const [n] = await t.db.query<{ data: Record<string, string> }>(`SELECT data FROM notifications WHERE template = 'NTF-09.deposit_applied'`);
    expect(render('NTF-09.deposit_applied', n!.data)).toMatchObject({ title: 'Deposit applied', body: `Your $50.00 deposit for 12D HIFU was taken off your bill at the visit · ${r.reference}.`, href: `/wallet/deposits/${id}` });
    expect(await t.count(`SELECT count(*)::text AS n FROM audit_entries WHERE item = $1 AND new_value = 'applied'`, [`wallet_instrument:${id}`])).toBe(1);
    // Same key: same reference, no second line or notification. A new key on an applied deposit: 409.
    expect(depositApplyResultSchema.parse((await t.apply(farah, id, k)).json()).reference).toBe(r.reference);
    expect(await t.count(`SELECT count(*)::text AS n FROM ledger_entries WHERE instrument_id = $1`, [id])).toBe(2);
    expect(await t.count(`SELECT count(*)::text AS n FROM notifications WHERE template = 'NTF-09.deposit_applied'`)).toBe(1);
    expect((await t.apply(farah, id)).statusCode).toBe(409);
    // No unused deposit any more: the hand-off gate is closed again.
    expect(prepayStatusSchema.parse((await t.req('GET', '/v1/prepay/status', maria)).json()).state).toBe('needs_payment');
    // WAL-06: "Deposit · 12D HIFU" −$50.00 with the card, and "Deposit applied · at your visit".
    const history = historyResponseSchema.parse((await t.req('GET', '/v1/wallet/history', maria)).json());
    expect(history.find((h) => h.id.startsWith('order:'))).toMatchObject({ title: 'Deposit · 12D HIFU', subtitle: 'Visa •••• 4242', amountCents: -5000, itemKind: 'deposit' });
    // F4: the applied row carries the deposit instrument (it opens WAL-14); the purchase keeps its order (PAY-09).
    expect(history.find((h) => h.id.startsWith('ledger:'))).toMatchObject({ title: 'Deposit applied', subtitle: 'at your visit', amountCents: -5000, itemKind: 'deposit', instrumentId: id, orderId: null });
    expect(history.find((h) => h.id.startsWith('order:'))?.instrumentId).toBeUndefined();
  });

  it('undo within 10 minutes → Unused again (and gone from history); after 10 minutes → 409 UNDO_EXPIRED', async () => {
    const t = await setup();
    const maria = await t.signIn(MARIA, { name: ['Maria', 'Chen'] });
    const { farah, olivia } = await t.staff();
    const id = await t.cardDeposit(maria);
    expect((await t.apply(farah, id)).statusCode).toBe(200);
    t.clock.t += 9 * MINUTE;
    const u = await t.undo(olivia, id);
    expect(u.statusCode).toBe(200);
    expect(u.json().deposit.status).toBe('unused');
    expect((await t.undo(olivia, id)).statusCode).toBe(200); // a repeat tap
    expect(await t.count(`SELECT count(*)::text AS n FROM ledger_entries WHERE instrument_id = $1 AND kind = 'reverse'`, [id])).toBe(1);
    const history = historyResponseSchema.parse((await t.req('GET', '/v1/wallet/history', maria)).json());
    expect(history.filter((h) => h.id.startsWith('ledger:'))).toEqual([]);
    expect(prepayStatusSchema.parse((await t.req('GET', '/v1/prepay/status', maria)).json()).state).toBe('paid');
    // Applied again; 10 minutes later the undo is closed.
    expect((await t.apply(farah, id)).statusCode).toBe(200);
    t.clock.t += 10 * MINUTE;
    const desk = await t.signIn(FARAH); // a fresh access token after the wait (the role is already there)
    const late = await t.undo(desk, id);
    expect(late.statusCode).toBe(409);
    expect(late.json().error.code).toBe('UNDO_EXPIRED');
    expect((await t.mine(await t.signIn(MARIA))).deposits[0]!.status).toBe('applied');
  });

  it('Editors and customers get 403 on every staff deposit route; staff never handle their own deposit', async () => {
    const t = await setup();
    const maria = await t.signIn(MARIA, { name: ['Maria', 'Chen'] });
    const { farah, eddie } = await t.staff();
    const id = await t.cardDeposit(maria);
    for (const who of [eddie, maria]) {
      const a = await t.apply(who, id);
      expect(a.statusCode).toBe(403);
      expect(a.json().error.missingPermission).toBe('prepay.deposit.apply');
      expect((await t.undo(who, id)).json().error.missingPermission).toBe('prepay.deposit.apply');
      const r = await t.refund(who, id);
      expect(r.statusCode).toBe(403);
      expect(r.json().error.missingPermission).toBe('prepay.deposit.refund');
    }
    // Farah's own deposit: another staff member must apply or refund it.
    const own = await t.cardDeposit(farah);
    expect((await t.apply(farah, own)).statusCode).toBe(403);
    expect((await t.refund(farah, own)).statusCode).toBe(403);
    expect(await t.count(`SELECT count(*)::text AS n FROM ledger_entries WHERE kind IN ('redeem', 'refund')`)).toBe(0);
  });
});

describe('deposit refunds: Owner and Front desk (D-QA-53, changes D-QA-49)', () => {
  it('card deposit: Front desk refunds it through the provider; the Owner can too; an applied deposit is refused until undone', async () => {
    const t = await setup();
    const maria = await t.signIn(MARIA, { name: ['Maria', 'Chen'] });
    const leila = await t.signIn(LEILA, { name: ['Leila', 'Karimi'] });
    const { farah, olivia } = await t.staff();
    const providerRefund = vi.spyOn(t.dev.integrations.payments, 'refund');
    const id = await t.cardDeposit(maria);
    expect((await t.apply(farah, id)).statusCode).toBe(200);
    const applied = await t.refund(farah, id);
    expect(applied.statusCode).toBe(409);
    expect(providerRefund).not.toHaveBeenCalled();
    expect((await t.undo(farah, id)).statusCode).toBe(200);
    const k = t.key();
    const r = depositRefundResultSchema.parse((await t.refund(farah, id, { idempotencyKey: k })).json());
    expect(r).toMatchObject({ refund: 'provider_succeeded', deposit: { status: 'refunded' } });
    expect(providerRefund).toHaveBeenCalledTimes(1);
    expect(providerRefund.mock.calls[0]![0]).toMatchObject({ amountCents: 5000 });
    expect(await t.db.query('SELECT reason FROM refunds')).toEqual([{ reason: 'Deposit refunded by the clinic' }]);
    // A retry with the same key is the same refund; a new one is refused.
    expect((await t.refund(farah, id, { idempotencyKey: k })).statusCode).toBe(200);
    expect(providerRefund).toHaveBeenCalledTimes(1);
    expect((await t.refund(farah, id)).statusCode).toBe(409);
    const [o] = await t.db.query<{ id: string; status: string }>(`SELECT id, status FROM orders WHERE kind = 'deposit' AND customer_id = $1`, [await t.customerId(MARIA[1])]);
    expect(o!.status).toBe('refunded');
    expect(receiptSchema.parse((await t.req('GET', `/v1/receipts/${o!.id}`, maria)).json()).deposit).toMatchObject({ status: 'refunded' });
    // The Owner refunds Leila's.
    const lid = await t.cardDeposit(leila);
    expect(depositRefundResultSchema.parse((await t.refund(olivia, lid)).json()).deposit.status).toBe('refunded');
    expect(providerRefund).toHaveBeenCalledTimes(2);
  });

  it('e-Transfer deposit: recorded only, with a required note; no provider call', async () => {
    const t = await setup();
    const maria = await t.signIn(MARIA, { name: ['Maria', 'Chen'] });
    const { farah } = await t.staff();
    const providerRefund = vi.spyOn(t.dev.integrations.payments, 'refund');
    const id = await t.etransferDeposit(maria, farah);
    expect((await t.mine(maria)).deposits[0]).toMatchObject({ method: 'etransfer', methodLabel: 'Interac e-Transfer' });
    const noNote = await t.refund(farah, id);
    expect(noNote.statusCode).toBe(400);
    expect(noNote.json().error).toMatchObject({ code: 'validation_failed', field: 'note' });
    const r = depositRefundResultSchema.parse((await t.refund(farah, id, { note: 'Refunded by e-Transfer, done by hand' })).json());
    expect(r).toMatchObject({ refund: 'recorded', deposit: { status: 'refunded' } });
    expect(providerRefund).not.toHaveBeenCalled();
    expect(await t.db.query('SELECT status, reason, provider_ref FROM refunds')).toEqual([{ status: 'succeeded', reason: 'Refunded by e-Transfer, done by hand', provider_ref: null }]);
    const history = historyResponseSchema.parse((await t.req('GET', '/v1/wallet/history', maria)).json());
    expect(history.find((h) => h.id.startsWith('refund:'))).toMatchObject({ title: 'Refund · Deposit · 12D HIFU', subtitle: 'to Interac e-Transfer', amountCents: 5000 });
    expect(await t.count(`SELECT count(*)::text AS n FROM audit_entries WHERE item = $1 AND new_value = 'refunded'`, [`wallet_instrument:${id}`])).toBe(1);
  });

  it('a deposit paid with clinic credit goes back to that credit', async () => {
    const t = await setup();
    const maria = await t.signIn(MARIA, { name: ['Maria', 'Chen'] });
    const { farah } = await t.staff();
    const [credit] = await t.db.query<{ id: string }>(
      `INSERT INTO wallet_instruments (customer_id, kind, label, source, status, created_at) SELECT id, 'credit', 'Clinic credit', 'clinic', 'active', now() FROM customers WHERE phone_e164 = $1 RETURNING id`,
      [MARIA[1]],
    );
    await t.db.query(`INSERT INTO ledger_entries (instrument_id, kind, amount_cents, label, idempotency_key, created_at) VALUES ($1, 'issue', 9500, 'Added by the clinic', 'seed', now())`, [credit!.id]);
    expect((await t.req('POST', '/v1/prepay/use-credit', maria, { serviceId: 'svc_hifu', idempotencyKey: t.key() })).statusCode).toBe(200);
    const id = (await t.mine(maria)).deposits[0]!.id;
    expect((await t.mine(maria)).deposits[0]).toMatchObject({ method: 'credit', methodLabel: 'Clinic credit' });
    expect(depositRefundResultSchema.parse((await t.refund(farah, id)).json()).refund).toBe('to_credit');
    expect(await t.count(`SELECT COALESCE(SUM(amount_cents), 0)::text AS n FROM ledger_entries WHERE instrument_id = $1`, [credit!.id])).toBe(9500);
    expect(await t.count(`SELECT count(*)::text AS n FROM ledger_entries WHERE instrument_id = $1 AND label = 'Deposit returned to credit'`, [credit!.id])).toBe(1);
  });
});

describe('WAL-01 / WAL-14 data and STF-27 Deposits', () => {
  it('GET /v1/wallet/deposits lists deposits and the e-Transfer waiting for the clinic; history shows it waiting', async () => {
    const t = await setup();
    const maria = await t.signIn(MARIA, { name: ['Maria', 'Chen'] });
    const o = await t.depositOrder(maria);
    const { reference } = etransferStartSchema.parse((await t.req('POST', `/v1/prepay/orders/${o.id}/etransfer`, maria, {})).json());
    expect((await t.mine(maria)).pending).toBeNull(); // code shown, not sent yet
    await t.req('POST', `/v1/prepay/etransfer/${reference}/sent`, maria, {});
    expect(await t.mine(maria)).toEqual({ deposits: [], pending: { reference, amountCAD: 50, serviceLabel: '12D HIFU', sentAt: expect.any(String), plan: 'deposit' } });
    const history = historyResponseSchema.parse((await t.req('GET', '/v1/wallet/history', maria)).json());
    expect(history[0]).toMatchObject({ title: 'e-Transfer deposit', subtitle: `${reference} · Waiting for the clinic`, amountCents: -5000, itemKind: 'deposit' });
  });

  it('the profile carries unused deposits and pending e-Transfers only for roles that act on them', async () => {
    const t = await setup();
    const maria = await t.signIn(MARIA, { name: ['Maria', 'Chen'] });
    const leila = await t.signIn(LEILA, { name: ['Leila', 'Karimi'] });
    const { farah } = await t.staff();
    const id = await t.cardDeposit(maria);
    const lo = await t.depositOrder(leila);
    const { reference } = etransferStartSchema.parse((await t.req('POST', `/v1/prepay/orders/${lo.id}/etransfer`, leila, {})).json());
    await t.req('POST', `/v1/prepay/etransfer/${reference}/sent`, leila, {});
    const profile = async (e164: string) => customerProfileSchema.parse((await t.req('GET', `/v1/staff/customers/${await t.customerId(e164)}`, farah)).json());
    const m = await profile(MARIA[1]);
    expect(m.deposits).toEqual([expect.objectContaining({ id, status: 'unused', amountCAD: 50 })]);
    expect(m.value).toEqual([]); // the deposit isn't listed again under Value
    expect((await profile(LEILA[1])).pendingEtransfers).toEqual([{ reference, amountCAD: 50, serviceLabel: '12D HIFU', plan: 'deposit' }]);
    await t.db.query(`DELETE FROM role_permissions WHERE role = 'Front desk' AND permission IN ('prepay.deposit.apply', 'prepay.deposit.refund', 'prepay.etransfer.confirm')`);
    try {
      expect(await profile(MARIA[1])).toMatchObject({ deposits: null, pendingEtransfers: null });
    } finally {
      await t.db.query(
        `INSERT INTO role_permissions (role, permission) VALUES ('Front desk', 'prepay.deposit.apply'), ('Front desk', 'prepay.deposit.refund'), ('Front desk', 'prepay.etransfer.confirm') ON CONFLICT DO NOTHING`,
      );
    }
  });
});

describe('NTF-15 reminder: deposit paid, not booked (PREPAY 10, D-QA-50)', () => {
  const DAY = 24 * 60 * MINUTE;
  const notes = async (t: Awaited<ReturnType<typeof setup>>) =>
    t.db.query<{ data: Record<string, string>; dedupe_key: string }>(`SELECT data, dedupe_key FROM notifications WHERE template = 'NTF-15.deposit_unbooked' ORDER BY id`);

  it('once per deposit after remindUnbookedDays, not before; a second run queues nothing; never expires the deposit', async () => {
    const t = await setup();
    const maria = await t.signIn(MARIA, { name: ['Maria', 'Chen'] });
    const paidAt = t.clock.t;
    const id = await t.cardDeposit(maria);
    expect(await remindUnbookedDeposits(t.db, paidAt + 2 * DAY - 60_000)).toEqual([]);
    expect(await remindUnbookedDeposits(t.db, paidAt + 2 * DAY + 60_000)).toEqual([id]);
    expect(await remindUnbookedDeposits(t.db, paidAt + 3 * DAY)).toEqual([]);
    const n = await notes(t);
    expect(n).toEqual([{ data: { instrumentId: id, amount: '$50.00', label: '12D HIFU', plan: 'deposit' }, dedupe_key: `NTF-15:${id}` }]);
    expect(render('NTF-15.deposit_unbooked', n[0]!.data)).toEqual({
      title: 'Your deposit is waiting',
      body: 'Your $50.00 deposit is waiting. Pick your time in Fresha whenever you’re ready.',
      href: `/wallet/deposits/${id}`,
    });
    t.clock.t = paidAt + 30 * DAY;
    expect((await t.mine(await t.signIn(MARIA))).deposits[0]!.status).toBe('unused');
  });

  it('not when the deposit was applied or refunded, a visit was booked since, or prepay is off', async () => {
    const t = await setup();
    const maria = await t.signIn(MARIA, { name: ['Maria', 'Chen'] });
    const leila = await t.signIn(LEILA, { name: ['Leila', 'Karimi'] });
    const { farah } = await t.staff();
    const paidAt = t.clock.t;
    const applied = await t.cardDeposit(maria);
    expect((await t.apply(farah, applied)).statusCode).toBe(200);
    const refunded = await t.cardDeposit(leila);
    expect((await t.refund(farah, refunded)).statusCode).toBe(200);
    expect(await remindUnbookedDeposits(t.db, paidAt + 3 * DAY)).toEqual([]);
    // Booked: a visit first seen in the Fresha read-back after the deposit was paid.
    const own = await t.cardDeposit(farah);
    await t.db.query(
      `INSERT INTO visits (customer_id, external_ref, source, service_name, starts_at, status, synced_at, first_seen_at) VALUES ($1, 'fr-1', 'fresha_sync', '12D HIFU', $2, 'confirmed', $3, $3)`,
      [await t.customerId(FARAH[1]), new Date(t.clock.t + 5 * DAY).toISOString(), new Date(t.clock.t + DAY).toISOString()],
    );
    expect(await remindUnbookedDeposits(t.db, t.clock.t + 3 * DAY)).toEqual([]);
    // Prepay off: nothing, even for an unused unbooked deposit; on again, it goes.
    await t.db.query(`DELETE FROM visits`);
    await t.db.exec(`UPDATE app_settings SET settings = jsonb_set(settings, '{prepay,enabled}', 'false') WHERE id = 1`);
    expect(await remindUnbookedDeposits(t.db, t.clock.t + 3 * DAY)).toEqual([]);
    await t.db.exec(`UPDATE app_settings SET settings = jsonb_set(settings, '{prepay,enabled}', 'true') WHERE id = 1`);
    expect(await remindUnbookedDeposits(t.db, t.clock.t + 3 * DAY)).toEqual([own]);
  });

  it('push + email by default; ACC-03 reminders off → both skipped (reminders_off); NTF-05 deposit push opens WAL-14, email PAY-09', async () => {
    const t = await setup();
    const maria = await t.signIn(MARIA, { name: ['Maria', 'Chen'] });
    const leila = await t.signIn(LEILA, { name: ['Leila', 'Karimi'] });
    for (const tok of [maria, leila]) expect((await t.req('POST', '/v1/me/devices', tok, { token: `ExponentPushToken[${tok.slice(-8)}]`, platform: 'ios' })).statusCode).toBe(200);
    await t.db.query(`UPDATE customers SET email = 'maria@example.com' WHERE phone_e164 = $1`, [MARIA[1]]);
    const send = vi.spyOn(t.dev.integrations.messages, 'send');
    const paidAt = t.clock.t;
    const mid = await t.cardDeposit(maria);
    await t.cardDeposit(leila);
    const orderId = (await t.mine(maria)).deposits[0]!.orderId!;
    await dispatchDue(t.db, t.dev.integrations, t.clock.t);
    const mariaId = await t.customerId(MARIA[1]);
    const mariaReceipt = send.mock.calls.map((c) => c[0]).filter((m) => m.template === 'payment_receipt' && m.data.recipient === mariaId);
    expect(mariaReceipt.find((m) => m.channel === 'push')!.data).toMatchObject({ title: 'Deposit paid', href: `/wallet/deposits/${mid}` });
    expect(mariaReceipt.find((m) => m.channel === 'email')!.data).toMatchObject({ subject: expect.stringMatching(/^Deposit paid: \$50\.00 · receipt #/), cta: 'View receipt', href: `/pay/receipt/${orderId}` });
    // Leila turned "Appointment reminders" off in ACC-03.
    await t.db.query(`INSERT INTO customer_preferences (customer_id, reminders, aftercare, updated_at) VALUES ($1, false, true, now())`, [await t.customerId(LEILA[1])]);
    const at = paidAt + 2 * DAY + MINUTE;
    expect(await remindUnbookedDeposits(t.db, at)).toHaveLength(2);
    await dispatchDue(t.db, t.dev.integrations, at);
    const rows = await t.db.query<{ phone: string; channel: string; status: string; reason: string | null }>(
      `SELECT c.phone_e164 AS phone, d.channel, d.status, d.reason FROM notification_deliveries d JOIN notifications n ON n.id = d.notification_id JOIN customers c ON c.id = d.recipient_id
        WHERE n.template = 'NTF-15.deposit_unbooked' ORDER BY c.phone_e164, d.channel`,
    );
    expect(rows).toEqual([
      { phone: MARIA[1], channel: 'email', status: 'sent', reason: null },
      { phone: MARIA[1], channel: 'push', status: 'sent', reason: null },
      { phone: LEILA[1], channel: 'email', status: 'skipped', reason: 'reminders_off' },
      { phone: LEILA[1], channel: 'push', status: 'skipped', reason: 'reminders_off' },
    ]);
  });
});
