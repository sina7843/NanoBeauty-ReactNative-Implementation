#!/usr/bin/env node
/**
 * Load the Nano Beauty QA sample data into a local development API (`npm run mock:load`), NG-DOC-5 / D-QA-06.
 *
 * Needs the stack up (`docker compose -f compose.docker.yaml up -d`, API on :4000 with DEV_OTP_SINK on). Everything
 * goes through the real API and ledger, so balances reconcile. The development-only routes it uses (`/v1/dev/*`)
 * exist only with DEV_OTP_SINK, which the API refuses outside APP_ENV=development. Safe to run again: each step checks
 * first and skips what already exists. Load it on a fresh database: a database loaded by the NANO-16 script keeps its
 * $50 rows (reset with `docker compose -f compose.docker.yaml down -v`).
 *
 * Order (NANO-17 phase 5):
 *   1. People and staff roles: (778) 555-0111 Olivia Owner, (778) 555-0112 Ethan Editor, (778) 555-0113 Farah Front desk.
 *   2. The clinic import (`npm run import:clinic -w apps/api`) from content/clinic-2026-12 with Olivia as --owner. It
 *      writes to the database directly: DATABASE_URL, else the compose.docker.yaml Postgres on 127.0.0.1:5432
 *      (development-only credentials). In production the import runs once, with the clinic Owner's own account.
 *   3. Customers, value and prepayments, on the imported service and package ids:
 *   Maria Chen   (604) 555-0123  $40 clinic credit, $95 gift card from Leila (code NB95-GFTC-ARD5), Laser · Underarms
 *                                 · 6 sessions (pkg_laser_underarms_6) with 3 left, a scheduled $50 gift to Sara, sample
 *                                 Fresha visits (12D HIFU · Full face today at 2:30 pm; Laser hair removal). $550.00
 *                                 paid in full with Apple Pay for 12D HIFU · Full face (receipt R-10517, Thu 10 Dec).
 *   Nina Patel   (604) 555-0171  $750.00 Klarna plan for 12D HIFU · Face and neck, charged $798.20 (fee $48.20,
 *                                 receipt R-10523, Fri 11 Dec), not booked yet.
 *   Leila Karimi (604) 555-0160  sent Maria the gift card. A $550.00 pay-in-full e-Transfer for 12D HIFU · Full face,
 *                                 NB-3P9X, sent 3 h ago, still pending (STF-43).
 *   Emma Wilson  (604) 555-0188  a $25.00 deposit e-Transfer sent 27 h ago, NB-9D2M, "Over 1 day" on STF-43. (The
 *                                 board's NB-9D2L can't exist: the code alphabet has no L.)
 *   Settings     local/dev only: card, Apple Pay, Google Pay, Klarna and Affirm switched on globally (STF-32, off by
 *                default, D-QA-57); the clinic's prepay values (0021, 0023) switched on, plus e-Transfers to
 *                payments@nanobeauty.ca (sample address), the sample processing fee 6% + $0.30 (STF-46), and
 *                e-Transfer expiry 2 days so Emma's 27 h transfer stays waiting (the clinic's 1 day would cancel it
 *                within a minute of loading).
 * Paid prepayments at a fixed past time go through the dev-only `/v1/dev/sample-deposit` route (the rows the paid flow
 * writes; the dev payment provider never moves money). e-Transfer "sent" times are relative to each run.
 * Times: BC is on permanent UTC-7 since tz 2026c (D-N13-01).
 */
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const API = process.env.API_URL ?? 'http://localhost:4000';
// compose.docker.yaml's Postgres (published on 127.0.0.1 only; development-only credentials).
const DATABASE_URL = process.env.DATABASE_URL ?? 'postgres://nano:nano_dev_only@localhost:5432/nano';
const CONTENT = fileURLToPath(new URL('../content/clinic-2026-12', import.meta.url));
const GIFT_CODE = 'NB95GFTCARD5';
const PEOPLE = {
  maria: ['6045550123', 'Maria', 'Chen'],
  leila: ['6045550160', 'Leila', 'Karimi'],
  owner: ['7785550111', 'Olivia', 'Owner (sample)'],
  editor: ['7785550112', 'Ethan', 'Editor (sample)'],
  desk: ['7785550113', 'Farah', 'Front desk (sample)'],
  emma: ['6045550188', 'Emma', 'Wilson'],
  nina: ['6045550171', 'Nina', 'Patel'],
};
const ROLES = { owner: 'Owner', editor: 'Editor', desk: 'Front desk' };
const area = (serviceId, ...names) => ({ serviceId, areas: { set: 'women', names } });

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

function importClinic() {
  // One command line through the shell (`npm` is a .cmd on Windows); only fixed values in it. The import CLI migrates
  // first, is idempotent and writes one audit entry per real run.
  const r = spawnSync(`npm run import:clinic -w apps/api -- --dir "${CONTENT}" --owner ${PEOPLE.owner[0]}`, { stdio: 'inherit', shell: true, env: { ...process.env, DATABASE_URL } });
  if (r.status !== 0) throw new Error('the clinic import failed (is the database reachable? set DATABASE_URL)');
}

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

  console.log(`Clinic import (--owner ${PEOPLE.owner[1]}, ${PEOPLE.owner[0]})`);
  importClinic();

  const m = tokens.maria;
  console.log("Maria's Fresha visits");
  const visits = await call('GET', '/v1/visits', undefined, m);
  for (const v of [...visits.upcoming, ...visits.past]) console.log(`  ${v.ref} ${v.serviceName}${v.detail ? ` · ${v.detail}` : ''} ${v.startsAt} ${v.status}`);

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
    // NB-19877 is Maria's past Fresha visit (Laser hair removal · Underarms with Anna), so the first use names it.
    for (let n = 0; n < 3; n++) await call('POST', '/v1/staff/redemptions', { instrumentId: pkg.id, sessions: 1, reference: `NB-1987${7 + n}`, idempotencyKey: key() }, tokens.desk);
    console.log('  Laser · Underarms · 6 sessions bought, 3 used at the desk');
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

  // ---------- NANO-17 three ways to pay (PAYMENT-RULES, BRIEF phase 5) ----------
  // The global switches are off by default (D-QA-57; with Stripe, turning them on is a release-checklist step). The
  // owner's phone checks pay with Apple Pay and Klarna on the dev provider, so local mock data turns them on.
  console.log('Payment methods (STF-32)');
  const ALL_METHODS = { card: true, applePay: true, googlePay: true, klarna: true, affirm: true };
  const rules = await call('GET', '/v1/settings');
  // NF-39: "Ways to pay on treatments" (financingLine) on too, so TRT-05 shows the pay line for the owner's checks.
  if (!isDeepStrictEqual(rules.settings.paymentMethods, ALL_METHODS) || !rules.settings.financingLine.on) {
    await call('PUT', '/v1/staff/settings/rules', { version: rules.version, settings: { ...rules.settings, paymentMethods: ALL_METHODS, financingLine: { ...rules.settings.financingLine, on: true } }, features: rules.features }, tokens.owner);
    console.log('  card, Apple Pay, Google Pay, Klarna and Affirm on; Ways to pay on treatments on (dev provider, local only)');
  } else console.log('  already on');

  console.log('Pay before booking settings');
  const current = await call('GET', '/v1/settings');
  const was = current.settings.prepay;
  const PREPAY = {
    ...was,
    enabled: true,
    etransfer: { ...was.etransfer, enabled: true, email: 'payments@nanobeauty.ca', expireDays: 2 },
    financing: { ...was.financing, fee: { enabled: true, percent: 6, fixedCAD: 0.3 } },
  };
  if (!isDeepStrictEqual(was, PREPAY)) {
    await call('PUT', '/v1/staff/settings/prepay', { version: current.version, prepay: PREPAY }, tokens.owner);
    console.log(`  on: $${PREPAY.amountCAD} deposit, pay in full, pay over time from $${PREPAY.financing.offerFromCAD} with the sample fee 6% + $0.30; e-Transfer payments@nanobeauty.ca (sample), gate ${PREPAY.etransfer.gate}, expiry 2 days`);
  } else console.log('  already set');

  // NF-39: one live sample offer so Home shows its Offers section (HOM-01 c06, HOM-02 c10).
  console.log('Sample offer');
  const SAMPLE_OFFER = 'Winter glow (sample)';
  const campaigns = await call('GET', '/v1/staff/campaigns', undefined, tokens.owner);
  const offer = campaigns.find((c) => c.name === SAMPLE_OFFER);
  if (!offer) {
    const draft = {
      placement: { home: true, push: false },
      template: 'own',
      eyebrow: 'Winter',
      title: SAMPLE_OFFER,
      summary: 'Sample offer for local checks only',
      body: null,
      photo: null,
      startsAt: '2026-12-01T17:00:00Z',
      endsAt: '2027-01-31T17:00:00Z',
      audience: 'all',
      discount: null,
      eligible: [{ title: 'Signature facial', was: 180, now: 144 }],
      terms: ['Sample offer. One per person.'],
      cta: { label: 'See treatments', href: '/treatments' },
      fallback: { label: 'See treatments', href: '/treatments' },
    };
    const made = await call('POST', '/v1/staff/campaigns', { draft }, tokens.owner);
    await call('POST', `/v1/staff/campaigns/${made.id}/publish`, { version: made.version }, tokens.owner);
    console.log('  live on Home until 31 Jan 2027');
  } else if (offer.state === 'draft') {
    // Left by a run that stopped at the publish step (NF-39).
    await call('POST', `/v1/staff/campaigns/${offer.id}/publish`, { version: offer.version }, tokens.owner);
    console.log('  was a draft; now live on Home until 31 Jan 2027');
  } else console.log('  already there');

  // Thu 10 Dec 2026 2:14 pm and Fri 11 Dec 11:05 am in Vancouver (UTC-7): 21:14Z and 18:05Z.
  console.log("Maria's payment in full");
  let r = await call('POST', '/v1/dev/sample-deposit', { phone: PEOPLE.maria[0], items: [area('svc_hifu', 'Full face')], plan: 'full', method: 'apple_pay', paidAt: '2026-12-10T21:14:00.000Z', receipt: 'R-10517' });
  console.log(r.created ? '  $550.00 for 12D HIFU · Full face, Apple Pay, paid Thu 10 Dec 2:14 pm (receipt #R-10517); visit today 2:30 pm' : '  already there');
  console.log("Nina's Klarna plan");
  r = await call('POST', '/v1/dev/sample-deposit', { phone: PEOPLE.nina[0], items: [area('svc_hifu', 'Face and neck')], plan: 'financed', method: 'klarna', paidAt: '2026-12-11T18:05:00.000Z', receipt: 'R-10523' });
  console.log(r.created ? '  $750.00 for 12D HIFU · Face and neck, Klarna, charged $798.20 (fee $48.20), paid Fri 11 Dec 11:05 am; not booked' : '  already there');

  const HOUR = 3_600_000;
  for (const [who, code, hours, items, plan, what] of [
    ['leila', 'NB-3P9X', 3, [area('svc_hifu', 'Full face')], 'full', '$550.00 in full for 12D HIFU · Full face'],
    ['emma', 'NB-9D2M', 27, [{ serviceId: 'svc_hifu' }], 'deposit', `$${PREPAY.amountCAD}.00 deposit for 12D HIFU`],
  ]) {
    console.log(`${PEOPLE[who][1]}'s e-Transfer ${code}`);
    const sentAt = new Date(Date.now() - hours * HOUR).toISOString();
    r = await call('POST', '/v1/dev/etransfer-sample', { code, sentAt });
    if (r.updated) {
      console.log(`  already there; sent time moved to ${hours} h ago`);
      continue;
    }
    if (r.exists) {
      console.log('  already handled by staff; left as it is');
      continue;
    }
    const order = await call('POST', '/v1/prepay/orders', { items, plan, idempotencyKey: `mock-etransfer-v2-${code}` }, tokens[who]);
    const start = await call('POST', `/v1/prepay/orders/${order.id}/etransfer`, {}, tokens[who]);
    await call('POST', `/v1/prepay/etransfer/${start.reference}/sent`, {}, tokens[who]);
    r = await call('POST', '/v1/dev/etransfer-sample', { code, from: start.reference, sentAt });
    if (!r.updated) throw new Error(`e-Transfer ${code} was not set up`);
    console.log(`  ${what} ($${start.amountCAD}), sent ${hours} h ago, waiting for the clinic`);
  }

  console.log("\nMaria's wallet now:");
  for (const i of await wallet(m)) console.log('  ', i.kind, i.role ?? '', i.label ?? '', i.balanceCents ?? '', i.sessions ? `${i.sessions.remaining}/${i.sessions.total}` : '');
  for (const who of ['maria', 'nina']) {
    const { deposits } = await call('GET', '/v1/wallet/deposits', undefined, tokens[who]);
    for (const d of deposits) console.log(`  ${PEOPLE[who][1]}: ${d.plan} $${d.amountCAD} ${d.serviceLabel} · ${d.methodLabel}${d.chargedCAD ? ` · charged $${d.chargedCAD} (fee $${d.feeCAD})` : ''} · ${d.status}`);
  }
  console.log(`\nDone. Sign-in codes: ${API}/v1/dev/otp?phone=<10 digits>`);
}

main().catch((e) => {
  console.error(`Failed: ${e.message}`);
  process.exit(1);
});
