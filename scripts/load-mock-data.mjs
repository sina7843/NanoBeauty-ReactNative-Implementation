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
 *                                 NANO-16: an unused $50 deposit for 12D HIFU, card Visa 4242, paid Thu 10 Dec 2:14 pm
 *                                 (receipt R-10482), for HOM-02 / WAL-14 / STF-27.
 *   Leila Karimi (604) 555-0160  sent Maria the gift card. NANO-16: a $50 e-Transfer sent 3 h ago, NB-3P9X (STF-43).
 *   Emma Wilson  (604) 555-0188  NANO-16: a $50 e-Transfer sent 27 h ago, NB-9D2M, "Over 1 day" on STF-43. (The manifest's
 *                                 NB-9D2L can't exist: the code alphabet has no L.)
 *   Staff        (778) 555-0111 Owner, (778) 555-0112 Editor, (778) 555-0113 Front desk.
 *   Settings     pay before booking on: $50, e-Transfer to payments@nanobeauty.ca (sample address), gate confirm,
 *                Klarna/Affirm from $200 (BUILD-BRIEF §3, local/dev only: needs the dev-only routes above).
 * e-Transfer "sent" times are relative to each run, so the STF-43 ages and badge read right whenever it runs.
 */
import { randomUUID } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';

const API = process.env.API_URL ?? 'http://localhost:4000';
const GIFT_CODE = 'NB95GFTCARD5';
const PEOPLE = {
  maria: ['6045550123', 'Maria', 'Chen'],
  leila: ['6045550160', 'Leila', 'Karimi'],
  owner: ['7785550111', 'Olivia', 'Owner (sample)'],
  editor: ['7785550112', 'Ethan', 'Editor (sample)'],
  desk: ['7785550113', 'Farah', 'Front desk (sample)'],
  emma: ['6045550188', 'Emma', 'Wilson'],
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

  // ---------- NANO-16 pay before booking (BUILD-BRIEF §3) ----------
  console.log('Pay before booking settings');
  const PREPAY = {
    enabled: true,
    amountCAD: 50,
    methods: { card: true, wallets: true, klarna: true, affirm: true },
    etransfer: { enabled: true, email: 'payments@nanobeauty.ca', gate: 'confirm', expireDays: 3 },
    financingMinCAD: 200,
    remindUnbookedDays: 2,
  };
  const current = await call('GET', '/v1/settings');
  if (!isDeepStrictEqual(current.settings.prepay, PREPAY)) {
    await call('PUT', '/v1/staff/settings/prepay', { version: current.version, prepay: PREPAY }, tokens.owner);
    console.log('  on: $50, e-Transfer payments@nanobeauty.ca (sample), gate confirm, financing from $200');
  } else console.log('  already set');

  console.log("Maria's unused deposit");
  // Thu 10 Dec 2026, 2:14 pm in Vancouver: BC is on permanent UTC-7 since tz 2026c (D-N13-01), so 21:14Z.
  const dep = await call('POST', '/v1/dev/sample-deposit', { phone: PEOPLE.maria[0], serviceId: 'svc_hifu', amountCents: 5000, paidAt: '2026-12-10T21:14:00.000Z', receipt: 'R-10482' });
  console.log(dep.created ? '  $50 for 12D HIFU, Visa •••• 4242, paid Thu 10 Dec 2:14 pm (receipt #R-10482)' : '  already there');

  const HOUR = 3_600_000;
  for (const [who, code, hours] of [
    ['leila', 'NB-3P9X', 3],
    ['emma', 'NB-9D2M', 27],
  ]) {
    console.log(`${PEOPLE[who][1]}'s e-Transfer ${code}`);
    const sentAt = new Date(Date.now() - hours * HOUR).toISOString();
    let r = await call('POST', '/v1/dev/etransfer-sample', { code, sentAt });
    if (r.updated) {
      console.log(`  already there; sent time moved to ${hours} h ago`);
      continue;
    }
    if (r.exists) {
      console.log('  already handled by staff; left as it is');
      continue;
    }
    const order = await call('POST', '/v1/prepay/orders', { serviceId: 'svc_hifu', idempotencyKey: `mock-etransfer-${code}` }, tokens[who]);
    const start = await call('POST', `/v1/prepay/orders/${order.id}/etransfer`, {}, tokens[who]);
    await call('POST', `/v1/prepay/etransfer/${start.reference}/sent`, {}, tokens[who]);
    r = await call('POST', '/v1/dev/etransfer-sample', { code, from: start.reference, sentAt });
    if (!r.updated) throw new Error(`e-Transfer ${code} was not set up`);
    console.log(`  $50 for 12D HIFU, sent ${hours} h ago, waiting for the clinic`);
  }

  console.log("\nMaria's wallet now:");
  for (const i of await wallet(m)) console.log('  ', i.kind, i.role ?? '', i.label ?? '', i.balanceCents ?? '', i.sessions ? `${i.sessions.remaining}/${i.sessions.total}` : '');
  console.log(`\nDone. Sign-in codes: ${API}/v1/dev/otp?phone=<10 digits>`);
}

main().catch((e) => {
  console.error(`Failed: ${e.message}`);
  process.exit(1);
});
