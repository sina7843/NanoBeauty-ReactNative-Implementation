#!/usr/bin/env node
/**
 * Load the Nano Beauty QA sample data into a local development API (`npm run mock:load`), NG-DOC-5 / D-QA-06.
 *
 * Needs the stack up (`docker compose -f compose.docker.yaml up -d`, API on :4000 with DEV_OTP_SINK on). Everything
 * goes through the real API and ledger, so balances reconcile. The two development-only routes it uses
 * (`/v1/dev/staff-role`, `/v1/dev/gift-code`) exist only with DEV_OTP_SINK, which the API refuses outside
 * APP_ENV=development. Safe to run again: each step checks first and skips what already exists.
 *
 * Creates:
 *   Maria Chen   (604) 555-0123  $40 clinic credit, $95 gift card from Leila (code NB95-GFTC-ARD5), laser package
 *                                 3 of 6 sessions left, a scheduled $50 gift to Sara, sample Fresha visits.
 *   Leila Karimi (604) 555-0160  sent Maria the gift card.
 *   Staff        (778) 555-0111 Owner, (778) 555-0112 Editor, (778) 555-0113 Front desk.
 */
import { randomUUID } from 'node:crypto';

const API = process.env.API_URL ?? 'http://localhost:4000';
const GIFT_CODE = 'NB95GFTCARD5';
const PEOPLE = {
  maria: ['6045550123', 'Maria', 'Chen'],
  leila: ['6045550160', 'Leila', 'Karimi'],
  owner: ['7785550111', 'Olivia', 'Owner (sample)'],
  editor: ['7785550112', 'Ethan', 'Editor (sample)'],
  desk: ['7785550113', 'Farah', 'Front desk (sample)'],
};
const ROLES = { owner: 'Owner', editor: 'Editor', desk: 'Front desk' };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const key = () => `mock-${randomUUID().replace(/-/g, '').slice(0, 24)}`;

async function call(method, path, body, token) {
  const res = await fetch(API + path, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const err = new Error(`${method} ${path} -> ${res.status} ${text.slice(0, 300)}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

async function signIn(phone) {
  let start;
  for (let attempt = 0; ; attempt++) {
    try {
      start = await call('POST', '/v1/auth/otp/start', { phone });
      break;
    } catch (e) {
      if (e.status !== 429 || attempt === 3) throw e;
      console.log(`  waiting for the resend timer on ${phone}…`);
      await sleep(32_000);
    }
  }
  const { code } = await call('GET', `/v1/dev/otp?phone=${phone}`);
  return (await call('POST', '/v1/auth/otp/verify', { challengeId: start.challengeId, code })).accessToken;
}

async function onboard(token, first, last, decision) {
  let me = await call('GET', '/v1/me', undefined, token);
  if (me.next === 'consents') {
    await call('POST', '/v1/me/consents', { terms: true, transactional: true, marketing: false }, token);
    me = await call('GET', '/v1/me', undefined, token);
  }
  if (me.next === 'profile' || me.customer?.firstName !== first) {
    await call('PUT', '/v1/me/profile', { firstName: first, lastName: last, email: null }, token);
    me = await call('GET', '/v1/me', undefined, token);
  }
  if (me.next === 'match') {
    await call('POST', '/v1/me/legacy-match', {}, token);
    await call('POST', '/v1/me/legacy-match/decision', { decision }, token);
    me = await call('GET', '/v1/me', undefined, token);
  }
  return me;
}

async function pay(token, orderBody) {
  const order = await call('POST', '/v1/orders', orderBody, token);
  const attempt = await call('POST', `/v1/orders/${order.id}/attempts`, { method: 'card', idempotencyKey: key() }, token);
  await call('POST', `/v1/payments/attempts/${attempt.id}/confirm`, { paymentToken: 'tok_visa' }, token);
  for (let i = 0; i < 10; i++) {
    const current = await call('GET', `/v1/orders/${order.id}`, undefined, token);
    if (current.status === 'paid') return current;
    await sleep(1000);
  }
  throw new Error(`order ${order.reference} did not become paid`);
}

const wallet = async (token) => (await call('GET', '/v1/wallet', undefined, token)).instruments;

async function main() {
  await call('GET', '/health/ready');
  const tokens = {};
  const ids = {};
  console.log('People');
  for (const [who, [phone, first, last]] of Object.entries(PEOPLE)) {
    tokens[who] = await signIn(phone);
    const me = await onboard(tokens[who], first, last, who === 'maria' ? 'looks_right' : 'new_client');
    ids[who] = me.customer.id;
    console.log(`  ${first} ${last} (${phone}) ready, next=${me.next}`);
  }

  console.log('Staff roles');
  for (const [who, role] of Object.entries(ROLES)) {
    await call('POST', '/v1/dev/staff-role', { phone: PEOPLE[who][0], role });
    console.log(`  ${PEOPLE[who][1]}: ${role}`);
  }
  // A role takes effect on the next sign-in.
  for (const who of Object.keys(ROLES)) tokens[who] = await signIn(PEOPLE[who][0]);

  const m = tokens.maria;
  const held = (await wallet(m)).filter((i) => (i.role ?? 'holder') !== 'sender');

  console.log('Clinic credit');
  if (!held.some((i) => i.kind === 'credit' && (i.balanceCents ?? 0) > 0)) {
    await call('POST', '/v1/staff/adjustments', { customerId: ids.maria, amountCents: 4000, label: 'Late cancellation credit', reason: 'Sample data: credit from a late cancellation', idempotencyKey: key() }, tokens.owner);
    console.log('  $40 added');
  } else console.log('  already there');

  console.log('Laser package');
  if (!held.some((i) => i.kind === 'package')) {
    await pay(m, { kind: 'package', packageId: 'pkg_laser_underarms_6', idempotencyKey: key() });
    const pkg = (await wallet(m)).find((i) => i.kind === 'package');
    for (let n = 0; n < 3; n++) await call('POST', '/v1/staff/redemptions', { instrumentId: pkg.id, sessions: 1, reference: `NB-1987${7 + n}`, idempotencyKey: key() }, tokens.desk);
    console.log('  bought, 3 of 6 sessions used at the desk');
  } else console.log('  already there');

  console.log('Gift card from Leila');
  if (!held.some((i) => i.kind === 'gift_card')) {
    const order = await pay(tokens.leila, {
      kind: 'gift',
      idempotencyKey: key(),
      gift: { design: 'birthday', amountCents: 9500, recipientName: 'Maria', recipientPhone: '6045550123', message: 'Happy birthday, Maria! Treat yourself.', sendAt: null },
    });
    let set = false;
    for (let i = 0; i < 10 && !set; i++) {
      set = (await call('POST', '/v1/dev/gift-code', { orderId: order.id, code: GIFT_CODE })).updated;
      if (!set) await sleep(1000);
    }
    if (!set) throw new Error('the gift was not delivered');
    await call('POST', '/v1/gifts/claim', { code: GIFT_CODE }, m);
    console.log(`  $95 claimed by Maria (code ${GIFT_CODE.slice(0, 4)}-${GIFT_CODE.slice(4, 8)}-${GIFT_CODE.slice(8)})`);
  } else console.log('  already there');

  console.log('Scheduled gift Maria sent to Sara');
  if (!(await wallet(m)).some((i) => i.role === 'sender')) {
    const sendAt = new Date(Date.now() + 5 * 86_400_000);
    sendAt.setUTCHours(17, 0, 0, 0);
    await pay(m, { kind: 'gift', idempotencyKey: key(), gift: { design: 'thanks', amountCents: 5000, recipientName: 'Sara', recipientPhone: '6045550157', message: 'Thank you for everything!', sendAt: sendAt.toISOString() } });
    console.log(`  $50 to Sara, sends ${sendAt.toISOString()}`);
  } else console.log('  already there');

  console.log("\nMaria's wallet now:");
  for (const i of await wallet(m)) console.log('  ', i.kind, i.role ?? '', i.label ?? '', i.balanceCents ?? '', i.sessions ? `${i.sessions.remaining}/${i.sessions.total}` : '');
  console.log(`\nDone. Sign-in codes: ${API}/v1/dev/otp?phone=<10 digits>`);
}

main().catch((e) => {
  console.error(`Failed: ${e.message}`);
  process.exit(1);
});
