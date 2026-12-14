import { approvalsResponseSchema, entitySchema, otpVerifyResponseSchema, staffServiceSchema, type CampaignDraft } from '@nano/contracts';
import { afterEach, describe, expect, it } from 'vitest';
import { buildApp } from '../app';
import { openDb } from '../db';
import { createDevIntegrations } from '../integrations';
import { migrate } from '../migrate';
import { dispatchDue } from '../notifications/dispatch';
import { onboard } from '../testOnboard';

// NANO-17 phase 4 (round 5 part 2): R5-DEV-11 (STF-14 "Ask an admin"), R5-STF-3 (STF-08 "Recently published").

let close: (() => Promise<unknown>) | undefined;
afterEach(async () => {
  await close?.();
  close = undefined;
});

const OWNER = ['7785550111', '+17785550111'] as const;
const OWNER2 = ['7785550112', '+17785550112'] as const;
const EDITOR = ['7785550122', '+17785550122'] as const;

async function setup() {
  const db = await openDb(process.env.TEST_DATABASE_URL);
  await migrate(db);
  await db.exec(
    'TRUNCATE push_devices, notification_deliveries, notifications, approvals, audit_entries, staff_roles, consents, used_refresh_tokens, sessions, auth_locks, otp_challenges, customers CASCADE;',
  );
  await db.exec(`UPDATE app_settings SET settings = jsonb_set(settings, '{secondApprover,on}', 'false') WHERE id = 1;`);
  const clock = { t: Date.parse('2026-10-06T17:00:00Z') };
  const dev = createDevIntegrations({ now: () => clock.t });
  const app = buildApp({ config: { NODE_ENV: 'test', LOG_LEVEL: 'silent' }, db, integrations: dev.integrations, auth: { now: () => clock.t, devOtpSink: dev.otpSink } });
  close = () => app.close();
  const req = (method: 'GET' | 'POST' | 'PUT', url: string, token?: string, payload?: object) =>
    app.inject({ method, url, ...(payload ? { payload } : {}), headers: token ? { authorization: `Bearer ${token}` } : {} });
  async function signIn(phone: string, e164: string, role: string, name: string) {
    clock.t += 31_000;
    await db.query(`INSERT INTO customers (phone_e164, first_name) VALUES ($1, $2) ON CONFLICT (phone_e164) DO NOTHING`, [e164, name]);
    await db.query(`INSERT INTO staff_roles (customer_id, role) SELECT id, $2 FROM customers WHERE phone_e164 = $1 ON CONFLICT DO NOTHING`, [e164, role]);
    const { challengeId } = (await req('POST', '/v1/auth/otp/start', undefined, { phone })).json();
    const token = otpVerifyResponseSchema.parse((await req('POST', '/v1/auth/otp/verify', undefined, { challengeId, code: dev.otpSink.get(e164)! })).json()).accessToken;
    await onboard(db, e164);
    return token;
  }
  const idOf = async (e164: string) => (await db.query<{ id: string }>('SELECT id FROM customers WHERE phone_e164 = $1', [e164]))[0]!.id;
  return { db, dev, clock, req, signIn, idOf };
}

describe('R5-DEV-11 STF-14 "Ask an admin"', () => {
  it('audited; the Owners get a staff push that opens the person in Team; once a day; 409 when already allowed', async () => {
    const t = await setup();
    const owner = await t.signIn(...OWNER, 'Owner', 'Naz');
    const owner2 = await t.signIn(...OWNER2, 'Owner', 'Sam');
    const editor = await t.signIn(...EDITOR, 'Editor', 'Maria');
    await t.req('POST', '/v1/me/devices', owner, { token: 'ExponentPushToken[owner]', platform: 'ios', staff: true });
    await t.req('POST', '/v1/me/devices', owner2, { token: 'ExponentPushToken[owner2]', platform: 'ios', staff: true });
    await t.req('POST', '/v1/me/devices', editor, { token: 'ExponentPushToken[editor]', platform: 'ios', staff: true });
    const editorId = await t.idOf(EDITOR[1]);

    const first = await t.req('POST', '/v1/staff/access-requests', editor, { permission: 'content.publish' });
    expect(first.statusCode).toBe(200);
    expect(first.json()).toEqual({ sent: true });
    // Asking again the same day answers sent:false and queues nothing more.
    expect((await t.req('POST', '/v1/staff/access-requests', editor, { permission: 'content.publish' })).json()).toEqual({ sent: false });
    // Something the person already has: 409, nothing queued.
    expect((await t.req('POST', '/v1/staff/access-requests', editor, { permission: 'content.draft' })).statusCode).toBe(409);
    // Not a permission: 400.
    expect((await t.req('POST', '/v1/staff/access-requests', editor, { permission: 'everything' })).statusCode).toBe(400);

    expect(await t.db.query(`SELECT item, field, new_value FROM audit_entries WHERE field = 'accessRequest'`)).toEqual([
      { item: `staff:${editorId}`, field: 'accessRequest', new_value: 'content.publish' },
    ]);
    await dispatchDue(t.db, t.dev.integrations, t.clock.t);
    const pushes = t.dev.outbox.filter((m) => m.channel === 'push');
    expect(pushes.map((m) => m.to).sort()).toEqual(['ExponentPushToken[owner2]', 'ExponentPushToken[owner]']);
    expect(pushes[0]!.data).toMatchObject({ title: 'Access request', href: `/staff/team/${editorId}`, audience: 'staff' });
    expect(pushes[0]!.data.body).toMatch(/^Maria asked for access \(content\.publish\)/);

    // The next day the same question may be asked again.
    t.clock.t += 24 * 3600_000;
    const tomorrow = await t.signIn(...EDITOR, 'Editor', 'Maria');
    expect((await t.req('POST', '/v1/staff/access-requests', tomorrow, { permission: 'content.publish' })).json()).toEqual({ sent: true });
  });

  it('a customer without staff access cannot ask', async () => {
    const t = await setup();
    t.clock.t += 31_000;
    await t.db.query(`INSERT INTO customers (phone_e164, first_name) VALUES ('+16045550123', 'Leila')`);
    const { challengeId } = (await t.req('POST', '/v1/auth/otp/start', undefined, { phone: '6045550123' })).json();
    const customer = otpVerifyResponseSchema.parse((await t.req('POST', '/v1/auth/otp/verify', undefined, { challengeId, code: t.dev.otpSink.get('+16045550123')! })).json()).accessToken;
    await onboard(t.db, '+16045550123');
    expect((await t.req('POST', '/v1/staff/access-requests', customer, { permission: 'content.publish' })).statusCode).toBe(403);
  });
});

const campaign = (over: Partial<CampaignDraft> = {}): CampaignDraft => ({
  placement: { home: false, push: false },
  template: 'own',
  eyebrow: 'Autumn',
  title: 'Halloween glow',
  summary: '20% off facials',
  body: null,
  photo: null,
  startsAt: '2026-10-07T17:00:00Z',
  endsAt: '2026-10-30T17:00:00Z',
  audience: 'all',
  discount: null,
  eligible: [{ title: 'Signature facial', was: 180, now: 144 }],
  terms: ['One per person'],
  cta: { label: 'See treatments', href: '/treatments' },
  fallback: { label: 'See treatments', href: '/treatments' },
  ...over,
});

describe('R5-STF-3 STF-08 "Recently published" says what changed and lists archives', () => {
  it('a price publish carries the change; a campaign publish its kind; an archive is an archive', async () => {
    const t = await setup();
    const owner = await t.signIn(...OWNER, 'Owner', 'Naz');
    await t.db.exec(`UPDATE services SET price = '{"kind":"fixed","amount":320}' WHERE id = 'svc_hifu';`);

    // Oldest: archive PRP Hair Treatment.
    const prp = staffServiceSchema.parse((await t.req('GET', '/v1/staff/services/svc_prp_hair', owner)).json());
    expect((await t.req('POST', '/v1/staff/services/svc_prp_hair/archive', owner, { version: prp.version })).statusCode).toBe(200);
    // Then: publish a campaign.
    t.clock.t += 60_000;
    const c = entitySchema.parse((await t.req('POST', '/v1/staff/campaigns', owner, { draft: campaign() })).json());
    expect((await t.req('POST', `/v1/staff/campaigns/${c.id}/publish`, owner, { version: c.version })).statusCode).toBe(200);
    // Newest: 12D HIFU price $320 → $250.
    t.clock.t += 60_000;
    const hifu = staffServiceSchema.parse((await t.req('GET', '/v1/staff/services/svc_hifu', owner)).json());
    const edited = staffServiceSchema.parse(
      (await t.req('PUT', '/v1/staff/services/svc_hifu/draft', owner, { version: hifu.version, draft: { ...hifu.draft, price: { kind: 'fixed', amount: 250 } } })).json(),
    );
    expect((await t.req('POST', '/v1/staff/services/svc_hifu/publish', owner, { version: edited.version })).json().outcome).toBe('published');

    const { recent } = approvalsResponseSchema.parse((await t.req('GET', '/v1/staff/approvals', owner)).json());
    expect(recent.slice(0, 3)).toEqual([
      {
        item: '12D HIFU',
        by: 'Naz',
        at: expect.any(String),
        action: 'published',
        itemType: 'service',
        change: { field: 'price', oldValue: '{"kind":"fixed","amount":320}', newValue: '{"kind":"fixed","amount":250}' },
      },
      { item: 'Halloween glow', by: 'Naz', at: expect.any(String), action: 'published', itemType: 'campaign', change: null },
      { item: 'PRP Hair Treatment', by: 'Naz', at: expect.any(String), action: 'archived', itemType: 'service', change: null },
    ]);
  });
});
