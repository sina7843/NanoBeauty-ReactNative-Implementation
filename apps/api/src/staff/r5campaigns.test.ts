import { entitySchema, offerPrice, otpVerifyResponseSchema, type CampaignDraft } from '@nano/contracts';
import { afterEach, describe, expect, it } from 'vitest';
import { buildApp } from '../app';
import { openDb } from '../db';
import { createDevIntegrations } from '../integrations';
import { migrate } from '../migrate';
import { onboard } from '../testOnboard';

// R5-DEV-2 (STF-06 / TAB-02): campaign Discount, eligible items picked from treatments, migration 0024.

let close: (() => Promise<unknown>) | undefined;
afterEach(async () => {
  await close?.();
  close = undefined;
});

async function setup() {
  const db = await openDb(process.env.TEST_DATABASE_URL);
  await migrate(db);
  await db.exec('TRUNCATE approvals, audit_entries, staff_roles, consents, sessions, auth_locks, otp_challenges, customers CASCADE;');
  await db.exec(`UPDATE app_settings SET settings = jsonb_set(settings, '{secondApprover,on}', 'false') WHERE id = 1;`);
  const clock = { t: Date.parse('2026-10-06T17:00:00Z') };
  const dev = createDevIntegrations({ now: () => clock.t });
  const app = buildApp({ config: { NODE_ENV: 'test', LOG_LEVEL: 'silent' }, db, integrations: dev.integrations, auth: { now: () => clock.t, devOtpSink: dev.otpSink } });
  close = () => app.close();
  const req = (method: 'GET' | 'POST' | 'PUT', url: string, token?: string, payload?: object) =>
    app.inject({ method, url, ...(payload ? { payload } : {}), headers: token ? { authorization: `Bearer ${token}` } : {} });
  const e164 = '+17785550111';
  await db.query(`INSERT INTO customers (phone_e164, first_name, last_name) VALUES ($1, 'Owner', 'Staff') ON CONFLICT (phone_e164) DO NOTHING`, [e164]);
  await db.query(`INSERT INTO staff_roles (customer_id, role) SELECT id, 'Owner' FROM customers WHERE phone_e164 = $1 ON CONFLICT DO NOTHING`, [e164]);
  const { challengeId } = (await req('POST', '/v1/auth/otp/start', undefined, { phone: '7785550111' })).json();
  const owner = otpVerifyResponseSchema.parse((await req('POST', '/v1/auth/otp/verify', undefined, { challengeId, code: dev.otpSink.get(e164)! })).json()).accessToken;
  await onboard(db, e164);
  return { db, req, owner };
}

const draft = (over: Partial<CampaignDraft> = {}): CampaignDraft => ({
  placement: { home: false, push: false },
  template: 'own',
  eyebrow: 'Winter',
  title: 'Winter glow',
  summary: '20% off facials',
  body: null,
  photo: null,
  startsAt: '2026-10-07T17:00:00Z',
  endsAt: '2026-10-30T17:00:00Z',
  audience: 'all',
  discount: { type: 'percent', value: 20 },
  eligible: [],
  terms: ['One per person'],
  cta: { label: 'See treatments', href: '/treatments' },
  fallback: { label: 'See treatments', href: '/treatments' },
  ...over,
});

describe('R5-DEV-2 campaign discount and picked treatments', () => {
  it('offerPrice: percent off and a cents amount off, to the cent, never below zero', () => {
    expect(offerPrice(180, { type: 'percent', value: 20 })).toBe(144);
    expect(offerPrice(99.99, { type: 'percent', value: 15 })).toBe(84.99);
    expect(offerPrice(180, { type: 'amount', value: 2550 })).toBe(154.5);
    expect(offerPrice(20, { type: 'amount', value: 5000 })).toBe(0);
  });

  it('0024: the Halloween campaign takes HALLO26’s 20% and the editor sees the linked code', async () => {
    const t = await setup();
    const [row] = await t.db.query<{ discount: unknown }>(`SELECT discount FROM campaigns WHERE id = 'cmp_halloween'`);
    expect(row!.discount).toEqual({ type: 'percent', value: 20 });
    const e = entitySchema.parse((await t.req('GET', '/v1/staff/campaigns/cmp_halloween', t.owner)).json());
    expect(e.linkedCodes).toEqual(['HALLO26']);
    expect(e.draft.discount).toEqual({ type: 'percent', value: 20 });
  });

  it('publishing prices a picked treatment from the catalogue and the discount, whatever the app sent', async () => {
    const t = await setup();
    const [svc] = await t.db.query<{ id: string; name: string; amount: number }>(
      `SELECT id, name, (price->>'amount')::numeric::float8 AS amount FROM services WHERE status = 'live' AND price->>'kind' = 'fixed' AND (price->>'amount')::numeric > 0 ORDER BY sort LIMIT 1`,
    );
    expect(svc).toBeTruthy();
    // A picked line without a discount can't be priced: the form marks the Discount section.
    const bare = entitySchema.parse((await t.req('POST', '/v1/staff/campaigns', t.owner, { draft: draft({ discount: null, eligible: [{ title: svc!.name, was: svc!.amount, now: svc!.amount, serviceId: svc!.id }] }) })).json());
    expect(bare.missingFields).toContain('discount');
    expect(bare.missing).toContain('Add the discount');

    const c = entitySchema.parse((await t.req('POST', '/v1/staff/campaigns', t.owner, { draft: draft({ eligible: [{ title: 'Typed name', was: 1, now: 0, serviceId: svc!.id }] }) })).json());
    expect(c.missing).toEqual([]);
    const pub = await t.req('POST', `/v1/staff/campaigns/${c.id}/publish`, t.owner, { version: c.version });
    expect(pub.statusCode).toBe(200);
    const [stored] = await t.db.query<{ eligible: unknown; discount: unknown }>('SELECT eligible, discount FROM campaigns WHERE id = $1', [c.id]);
    expect(stored!.discount).toEqual({ type: 'percent', value: 20 });
    expect(stored!.eligible).toEqual([{ title: svc!.name, was: svc!.amount, now: offerPrice(svc!.amount, { type: 'percent', value: 20 }), serviceId: svc!.id }]);
    // OFR-01 shows the same truthful line to customers.
    const offer = (await t.req('GET', `/v1/offers/${c.id}`)).json();
    expect(JSON.stringify(offer)).toContain(svc!.name);
  });

  // The seeds hold both slots (cmp_autumn_laser 1, cmp_halloween 2) and still run at the test clock (6 Oct 2026).
  it('NF-39: an ended offer frees its Home slot and the lowest free one is used; two still running (one of them paused) refuse a third', async () => {
    const t = await setup();
    const end = (id: string) => t.db.query('UPDATE campaigns SET starts_at = $2, ends_at = $3 WHERE id = $1', [id, '2026-09-01T17:00:00Z', '2026-10-05T17:00:00Z']);
    const ranks = async () => Object.fromEntries((await t.db.query<{ id: string; home_rank: number }>('SELECT id, home_rank FROM campaigns WHERE home_rank IS NOT NULL')).map((r) => [r.id, r.home_rank]));
    const create = async (title: string) =>
      entitySchema.parse(
        (await t.req('POST', '/v1/staff/campaigns', t.owner, { draft: draft({ title, discount: null, placement: { home: true, push: false }, eligible: [{ title: 'Signature facial', was: 180, now: 144 }] }) })).json(),
      );
    const publish = (c: { id: string; version: number }) => t.req('POST', `/v1/staff/campaigns/${c.id}/publish`, t.owner, { version: c.version });

    const third = await create('Third offer');
    const full = await publish(third);
    expect(full.statusCode).toBe(409);
    expect(full.json().error.message).toContain('Home already shows two offers');
    await t.db.query(`UPDATE campaigns SET paused = true WHERE id = 'cmp_halloween'`);
    expect((await publish(third)).statusCode).toBe(409);
    expect(await ranks()).toEqual({ cmp_autumn_laser: 1, cmp_halloween: 2 });

    // Slot 2 ended, then slot 1 ended while 2 is taken: each time the free one.
    await end('cmp_halloween');
    expect((await publish(third)).statusCode).toBe(200);
    expect(await ranks()).toEqual({ cmp_autumn_laser: 1, [third.id]: 2 });
    await end('cmp_autumn_laser');
    const fourth = await create('Fourth offer');
    expect((await publish(fourth)).statusCode).toBe(200);
    expect(await ranks()).toEqual({ [fourth.id]: 1, [third.id]: 2 });

    // Both ended (the fresh database on a later date): the new offer gets a slot, not a 409.
    for (const id of [third.id, fourth.id]) await end(id);
    const fifth = await create('Fifth offer');
    expect(fifth.missing).toEqual([]);
    expect((await publish(fifth)).statusCode).toBe(200);
    expect(await ranks()).toEqual({ [fifth.id]: 1 });
  });

  it('a percent over 100 is refused', async () => {
    const t = await setup();
    const res = await t.req('POST', '/v1/staff/campaigns', t.owner, { draft: draft({ discount: { type: 'percent', value: 120 } }) });
    expect(res.statusCode).toBe(400);
  });
});
