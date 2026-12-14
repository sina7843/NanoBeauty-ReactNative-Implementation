import { customerProfileSchema, entitySchema, homeLayoutViewSchema, inboxPageSchema, otpVerifyResponseSchema, type CampaignDraft, type PackageDraft } from '@nano/contracts';
import { afterEach, describe, expect, it } from 'vitest';
import { buildApp } from '../app';
import { openDb } from '../db';
import { createDevIntegrations } from '../integrations';
import { migrate } from '../migrate';
import { onboard } from '../testOnboard';
import { auditAction } from './routes';

let close: (() => Promise<unknown>) | undefined;
afterEach(async () => {
  await close?.();
  close = undefined;
});

const OWNER = ['7785550111', '+17785550111'] as const;
const OWNER2 = ['7785550112', '+17785550112'] as const;
const EDITOR = ['7785550122', '+17785550122'] as const;
const DESK = ['7785550100', '+17785550100'] as const;
const CUSTOMER = ['6045550123', '+16045550123'] as const;

export async function opsSetup(opts: { sampleLegacy?: boolean } = {}) {
  const db = await openDb(process.env.TEST_DATABASE_URL);
  await migrate(db);
  await db.exec(
    'TRUNCATE push_messages, staff_invites, catalog_imports, media, approvals, balance_help_cases, ledger_entries, wallet_instruments, refunds, provider_events, payment_attempts, orders, privacy_requests, customer_preferences, notifications, visit_requests, booking_handoffs, visits, audit_entries, staff_roles, consents, used_refresh_tokens, sessions, auth_locks, otp_challenges, support_questions, promo_redemptions, legacy_match_cases, customers CASCADE;',
  );
  await db.exec(`UPDATE app_settings SET settings = jsonb_set(settings, '{secondApprover,on}', 'false') WHERE id = 1;`);
  const clock = { t: Date.parse('2026-10-06T17:00:00Z') };
  const dev = createDevIntegrations({ now: () => clock.t, sampleLegacy: opts.sampleLegacy });
  const app = buildApp({ config: { NODE_ENV: 'test', LOG_LEVEL: 'silent' }, db, integrations: dev.integrations, auth: { now: () => clock.t, devOtpSink: dev.otpSink } });
  close = () => app.close();
  const req = (method: 'GET' | 'POST' | 'PUT', url: string, token?: string, payload?: object) =>
    app.inject({ method, url, ...(payload ? { payload } : {}), headers: token ? { authorization: `Bearer ${token}` } : {} });
  async function signIn(phone: string, e164: string, role?: string) {
    clock.t += 31_000;
    if (role) {
      await db.query(`INSERT INTO customers (phone_e164, first_name, last_name) VALUES ($1, $2, 'Staff') ON CONFLICT (phone_e164) DO NOTHING`, [e164, role.replace(' ', '')]);
      await db.query(`INSERT INTO staff_roles (customer_id, role) SELECT id, $2 FROM customers WHERE phone_e164 = $1 ON CONFLICT DO NOTHING`, [e164, role]);
    }
    const { challengeId } = (await req('POST', '/v1/auth/otp/start', undefined, { phone })).json();
    const token = otpVerifyResponseSchema.parse((await req('POST', '/v1/auth/otp/verify', undefined, { challengeId, code: dev.otpSink.get(e164)! })).json()).accessToken;
    await onboard(db, e164);
    return token;
  }
  const entity = async (token: string, plural: string, id: string) => entitySchema.parse((await req('GET', `/v1/staff/${plural}/${id}`, token)).json());
  return { db, dev, clock, req, signIn, entity, OWNER, OWNER2, EDITOR, DESK, CUSTOMER };
}

const pkg = (over: Partial<PackageDraft> = {}): PackageDraft => ({
  photo: null,
  name: 'Winter glow x3',
  serviceId: 'svc_hifu',
  sessions: 3,
  priceCents: 90000,
  regularCents: 105000,
  validityMonths: 12,
  terms: ['Valid 12 months'],
  visibility: 'live',
  ...over,
});
const cmp = (over: Partial<CampaignDraft> = {}): CampaignDraft => ({
  placement: { home: false, push: false },
  template: 'own',
  eyebrow: 'Winter',
  title: 'Winter glow',
  summary: 'Save on facials',
  body: null,
  photo: null,
  startsAt: '2026-11-01T17:00:00Z',
  endsAt: '2026-11-30T17:00:00Z',
  audience: 'all',
  discount: null,
  eligible: [{ title: 'Signature facial', was: 180, now: 144 }],
  terms: ['One per person'],
  cta: { label: 'See treatments', href: '/treatments' },
  fallback: { label: 'See treatments', href: '/treatments' },
  ...over,
});

describe('selling items share the draft model (STF-05/07/15/16, D35/D36)', () => {
  it('front desk and customers are refused with the missing permission', async () => {
    const t = await opsSetup();
    const desk = await t.signIn(...DESK, 'Front desk');
    const customer = await t.signIn(...CUSTOMER);
    for (const token of [desk, customer]) {
      for (const [m, url, body] of [
        ['GET', '/v1/staff/packages'],
        ['POST', '/v1/staff/campaigns', { draft: cmp() }],
        ['POST', '/v1/staff/promo-codes/GLOW25/publish', { version: 1 }],
        ['PUT', '/v1/staff/policies/booking/draft', { version: 1, draft: {} }],
        ['GET', '/v1/staff/professionals'],
      ] as const) {
        const res = await t.req(m, url, token, body);
        expect(res.statusCode, url).toBe(403);
        expect(res.json().error.missingPermission).toBeTruthy();
      }
    }
  });

  it('a new package is a draft nobody can buy; the Owner publishes it; a price change waits for a second approver', async () => {
    const t = await opsSetup();
    const editor = await t.signIn(...EDITOR, 'Editor');
    const owner = await t.signIn(...OWNER, 'Owner');
    const owner2 = await t.signIn(...OWNER2, 'Owner');
    const created = entitySchema.parse((await t.req('POST', '/v1/staff/packages', editor, { draft: pkg() })).json());
    expect(created.state).toBe('draft');
    const buyable = async () => (await t.req('GET', '/v1/packages', owner)).json().map((p: { id: string }) => p.id);
    expect(await buyable()).not.toContain(created.id);
    // Editors can't publish.
    expect((await t.req('POST', `/v1/staff/packages/${created.id}/publish`, editor, { version: created.version })).statusCode).toBe(403);
    const pub = (await t.req('POST', `/v1/staff/packages/${created.id}/publish`, owner, { version: created.version })).json();
    expect(pub.outcome).toBe('published');
    expect(await buyable()).toContain(created.id);

    await t.db.exec(`UPDATE app_settings SET settings = jsonb_set(settings, '{secondApprover,on}', 'true') WHERE id = 1;`);
    const live = await t.entity(owner, 'packages', created.id);
    const saved = entitySchema.parse((await t.req('PUT', `/v1/staff/packages/${created.id}/draft`, owner, { version: live.version, draft: pkg({ priceCents: 80000 }) })).json());
    expect(saved.highRiskChanges).toEqual(['price']);
    // R4-STF-12: the change in words for the publish confirm.
    expect(saved.changeLines).toEqual(['Price: $900 → $800']);
    // Stale version: 409, no force-save.
    expect((await t.req('PUT', `/v1/staff/packages/${created.id}/draft`, editor, { version: live.version, draft: pkg() })).statusCode).toBe(409);
    const waiting = (await t.req('POST', `/v1/staff/packages/${created.id}/publish`, owner, { version: saved.version })).json();
    expect(waiting.outcome).toBe('waiting');
    const [row] = await t.db.query<{ price_cents: number }>('SELECT price_cents FROM packages WHERE id = $1', [created.id]);
    expect(row!.price_cents).toBe(90000);
    const queue = (await t.req('GET', '/v1/staff/approvals', owner2)).json();
    const a = queue.waiting.find((x: { itemId: string }) => x.itemId === created.id);
    expect(a).toMatchObject({ itemType: 'package', itemName: 'Winter glow x3', fields: ['price'] });
    // NG-WP-6 / R4-STF-12: the approval shows the diff (STF-09 ApprovalItem); NTF-12 says "a price change", never the keys.
    expect(a.summary).toBe('Price: $900 → $800');
    const [note] = await t.db.query<{ data: Record<string, string> }>(`SELECT data FROM notifications WHERE template = 'NTF-12.approval_needed' ORDER BY id DESC LIMIT 1`);
    expect(note!.data.change).toBe('a price change');
    // Not by the submitter.
    expect((await t.req('POST', `/v1/staff/approvals/${a.id}/decide`, owner, { decision: 'approve' })).statusCode).toBe(403);
    expect((await t.req('POST', `/v1/staff/approvals/${a.id}/decide`, owner2, { decision: 'approve' })).statusCode).toBe(200);
    const [after] = await t.db.query<{ price_cents: number }>('SELECT price_cents FROM packages WHERE id = $1', [created.id]);
    expect(after!.price_cents).toBe(80000);
    const audit = await t.db.query<{ field: string; old_value: string; new_value: string }>(`SELECT field, old_value, new_value FROM audit_entries WHERE item = $1 AND field = 'priceCents' ORDER BY id`, [`package:${created.id}`]);
    expect(audit.at(-1)).toEqual({ field: 'priceCents', old_value: '90000', new_value: '80000' });
  });

  it('published items are archived not deleted; drafts delete; restore comes back as a draft', async () => {
    const t = await opsSetup();
    const owner = await t.signIn(...OWNER, 'Owner');
    const c = entitySchema.parse((await t.req('POST', '/v1/staff/campaigns', owner, { draft: cmp() })).json());
    const pub = (await t.req('POST', `/v1/staff/campaigns/${c.id}/publish`, owner, { version: c.version })).json().entity;
    expect(pub.state).toBe('live');
    // STF-05 row: "summary · 1 Nov – 30 Nov" and the range for the month grid.
    const row = (await t.req('GET', '/v1/staff/campaigns', owner)).json().find((x: { id: string }) => x.id === c.id);
    expect(row.subtitle).toMatch(/^Save on facials · \d+ \w{3} – \d+ \w{3}$/);
    expect(row.range).toEqual({ start: '2026-11-01T17:00:00.000Z', end: expect.any(String) });
    expect((await t.req('POST', `/v1/staff/campaigns/${c.id}/delete`, owner, { version: pub.version })).statusCode).toBe(409);
    const archived = (await t.req('POST', `/v1/staff/campaigns/${c.id}/archive`, owner, { version: pub.version })).json();
    expect(archived.state).toBe('archived');
    const restored = (await t.req('POST', `/v1/staff/campaigns/${c.id}/restore`, owner, { version: archived.version })).json();
    expect(restored.state).toBe('draft');
    const [r] = await t.db.query<{ published: boolean }>('SELECT published FROM campaigns WHERE id = $1', [c.id]);
    expect(r!.published).toBe(false);
    // Customers saw it once: restore doesn't make it deletable, and a link to it shows the ended page.
    expect(restored.deletable).toBe(false);
    expect((await t.req('POST', `/v1/staff/campaigns/${c.id}/delete`, owner, { version: restored.version })).statusCode).toBe(409);
    expect((await t.req('GET', `/v1/offers/${c.id}`)).json().offer.state).toBe('expired');
    // ST-8: not deletable means archivable again (the list shows Archive exactly when `deletable` is false).
    expect((await t.req('POST', `/v1/staff/campaigns/${c.id}/archive`, owner, { version: restored.version })).json().state).toBe('archived');

    const d = entitySchema.parse((await t.req('POST', '/v1/staff/campaigns', owner, { draft: cmp({ title: 'Never live' }) })).json());
    expect((await t.req('POST', `/v1/staff/campaigns/${d.id}/delete`, owner, { version: d.version })).json()).toEqual({ deleted: true });
  });

  it('a campaign can be paused, ended and reused for next year', async () => {
    const t = await opsSetup();
    const owner = await t.signIn(...OWNER, 'Owner');
    const c = entitySchema.parse((await t.req('POST', '/v1/staff/campaigns', owner, { draft: cmp({ startsAt: '2026-10-01T17:00:00Z' }) })).json());
    let e = (await t.req('POST', `/v1/staff/campaigns/${c.id}/publish`, owner, { version: c.version })).json().entity;
    e = (await t.req('POST', `/v1/staff/campaigns/${c.id}/pause`, owner, { version: e.version })).json();
    const rows = (await t.req('GET', '/v1/staff/campaigns', owner)).json();
    expect(rows.find((r: { id: string }) => r.id === c.id).phase).toBe('paused');
    e = (await t.req('POST', `/v1/staff/campaigns/${c.id}/end`, owner, { version: e.version })).json();
    expect(Date.parse(e.live.endsAt)).toBeLessThanOrEqual(t.clock.t);
    const copy = entitySchema.parse((await t.req('POST', `/v1/staff/campaigns/${c.id}/duplicate`, owner, {})).json());
    expect(copy.state).toBe('draft');
    expect(copy.draft.startsAt).toBe('2027-10-01T17:00:00.000Z');
  });

  it('API-6: the Halloween template starts from the seeded campaign and both dates move together', async () => {
    const t = await opsSetup();
    t.clock.t = Date.parse('2026-11-15T17:00:00Z'); // after this year's Halloween offer
    const owner = await t.signIn(...OWNER, 'Owner');
    const d = (await t.req('GET', '/v1/staff/campaign-templates/halloween', owner)).json();
    expect(d.title).toBeTruthy(); // from the seeded campaign, not a blank one
    expect(d.startsAt.startsWith('2027-')).toBe(true);
    expect(Date.parse(d.endsAt)).toBeGreaterThan(Date.parse(d.startsAt));
  });

  it('NG-API-10: a template never returns the source campaign’s own dates', async () => {
    const t = await opsSetup();
    const owner = await t.signIn(...OWNER, 'Owner');
    const [src] = await t.db.query<{ starts_at: Date; ends_at: Date }>(`SELECT starts_at, ends_at FROM campaigns WHERE template = 'halloween' ORDER BY starts_at DESC LIMIT 1`);
    const plus = (d: Date, years: number) => {
      const x = new Date(d);
      x.setUTCFullYear(x.getUTCFullYear() + years);
      return x.toISOString();
    };
    // Today (6 Oct 2026) is before this year's Halloween offer starts: next year's dates, not the same ones.
    expect(src!.starts_at.getTime()).toBeGreaterThan(t.clock.t);
    const upcoming = (await t.req('GET', '/v1/staff/campaign-templates/halloween', owner)).json();
    expect(upcoming).toMatchObject({ startsAt: plus(src!.starts_at, 1), endsAt: plus(src!.ends_at, 1) });
    // A source from two years ago moves to the first future year.
    await t.db.query(`UPDATE campaigns SET starts_at = $1, ends_at = $2 WHERE template = 'halloween'`, [plus(src!.starts_at, -2), plus(src!.ends_at, -2)]);
    const old = (await t.req('GET', '/v1/staff/campaign-templates/halloween', owner)).json();
    expect(old.startsAt).toBe(plus(src!.starts_at, 0));
  });

  it('ST-5: the campaign list is in date order (soonest first)', async () => {
    const t = await opsSetup();
    const owner = await t.signIn(...OWNER, 'Owner');
    await t.req('POST', '/v1/staff/campaigns', owner, { draft: cmp({ title: 'Later', startsAt: '2027-03-01T17:00:00Z', endsAt: '2027-03-10T17:00:00Z' }) });
    const ids = (await t.req('GET', '/v1/staff/campaigns', owner)).json().map((r: { id: string }) => r.id);
    const starts = await Promise.all(ids.map(async (id: string) => (await t.db.query<{ starts_at: Date }>('SELECT starts_at FROM campaigns WHERE id = $1', [id]))[0]!.starts_at.getTime()));
    expect(ids.length).toBeGreaterThan(1);
    expect(starts).toEqual([...starts].sort((a, b) => a - b));
  });

  it('promo codes: unique, not renameable; a draft code is invalid to customers until published', async () => {
    const t = await opsSetup();
    const owner = await t.signIn(...OWNER, 'Owner');
    const customer = await t.signIn(...CUSTOMER);
    const draft = { code: 'SNOW10', description: '10% off facials', discount: { type: 'percent', value: 10 }, appliesTo: 'category:facials', appliesLabel: 'facials', campaignId: null, startsAt: null, endsAt: null, totalLimit: 50, perPerson: 1 };
    expect((await t.req('POST', '/v1/staff/promo-codes', owner, { draft: { ...draft, code: 'GLOW25' } })).statusCode).toBe(409);
    const p = entitySchema.parse((await t.req('POST', '/v1/staff/promo-codes', owner, { draft })).json());
    expect(p.id).toBe('SNOW10');
    const check = async () => (await t.req('POST', '/v1/promo/validate', customer, { code: 'SNOW10' })).json().state;
    expect(await check()).toBe('invalid');
    expect((await t.req('PUT', '/v1/staff/promo-codes/SNOW10/draft', owner, { version: p.version, draft: { ...draft, code: 'SNOW11' } })).statusCode).toBe(409);
    await t.req('POST', '/v1/staff/promo-codes/SNOW10/publish', owner, { version: p.version });
    expect(await check()).toBe('valid');
  });

  it('a professional with a photo or bio can’t go live without consent; hidden people leave the customer list', async () => {
    const t = await opsSetup();
    const owner = await t.signIn(...OWNER, 'Owner');
    const p = entitySchema.parse((await t.req('POST', '/v1/staff/professionals', owner, { draft: { name: 'Mina R.', title: 'Laser specialist', bio: 'Ten years.', photo: null, consent: false, visible: true } })).json());
    expect(p.missing[0]).toMatch(/consent/i);
    expect((await t.req('POST', `/v1/staff/professionals/${p.id}/publish`, owner, { version: p.version })).statusCode).toBe(409);
    const s = entitySchema.parse((await t.req('PUT', `/v1/staff/professionals/${p.id}/draft`, owner, { version: p.version, draft: { ...p.draft, consent: true } })).json());
    expect((await t.req('POST', `/v1/staff/professionals/${p.id}/publish`, owner, { version: s.version })).json().outcome).toBe('published');
    const list = async () => (await t.req('GET', '/v1/catalog')).json().professionals.map((x: { id: string }) => x.id);
    expect(await list()).toContain(p.id);
    const now = await t.entity(owner, 'professionals', p.id);
    const hidden = entitySchema.parse((await t.req('PUT', `/v1/staff/professionals/${p.id}/draft`, owner, { version: now.version, draft: { ...now.draft, visible: false } })).json());
    await t.req('POST', `/v1/staff/professionals/${p.id}/publish`, owner, { version: hidden.version });
    expect(await list()).not.toContain(p.id);
  });

  it('policies: each publish adds a version customers see; history is kept', async () => {
    const t = await opsSetup();
    t.clock.t = Date.parse('2026-10-07T01:30:00Z');
    const owner = await t.signIn(...OWNER, 'Owner');
    const p = await t.entity(owner, 'policies', 'booking');
    const draft = { title: 'Booking policy', sections: [{ heading: 'Changes', body: 'Change up to 48 hours before.' }], changeNote: 'Clearer change window' };
    const s = entitySchema.parse((await t.req('PUT', '/v1/staff/policies/booking/draft', owner, { version: p.version, draft })).json());
    expect(s.highRiskChanges).toEqual(['policy']);
    await t.req('POST', '/v1/staff/policies/booking/publish', owner, { version: s.version });
    // NG-ST-other c: published at 6:30 pm PT on 6 Oct (01:30 UTC on 7 Oct) → dated 6 Oct, the clinic's day.
    expect((await t.req('GET', '/v1/policies/booking')).json().updatedOn).toBe('2026-10-06');
    const after = await t.entity(owner, 'policies', 'booking');
    // 0021 published the clinic's cancellation text as v2 (D-QA-54); 0023 the no-fees v2.0 as v3 (D-QA-62).
    expect((after.history ?? []).map((h) => h.note)).toEqual([
      'Clearer change window',
      'Booking policy v2.0: no fees (13 Dec 2026)',
      'Clinic cancellation policy (clinic answers, 10 Dec 2026)',
      'First version',
    ]);
    const customer = (await t.req('GET', '/v1/policies/booking')).json();
    expect(customer.version).toBe('v4');
    expect(customer.sections[0].body).toBe('Change up to 48 hours before.');
  });
});

const settingsVersion = async (t: Awaited<ReturnType<typeof opsSetup>>) => (await t.req('GET', '/v1/settings')).json().version as number;

describe('support content (STF-10, ADMIN 05)', () => {
  it('a new question is a draft customers can’t see; publishing puts it on the hub; archiving takes it off', async () => {
    const t = await opsSetup();
    const owner = await t.signIn(...OWNER, 'Owner');
    const hub = async () => (await t.req('GET', '/v1/support')).json().articles.map((a: { id: string }) => a.id);
    const a = entitySchema.parse((await t.req('POST', '/v1/staff/articles', owner, { draft: { title: 'Can I come with a cold?', body: ['Please rebook if you are unwell.'], onHub: true } })).json());
    expect(await hub()).not.toContain(a.id);
    expect((await t.req('GET', `/v1/support/articles/${a.id}`)).statusCode).toBe(404);
    const pub = (await t.req('POST', `/v1/staff/articles/${a.id}/publish`, owner, { version: a.version })).json().entity;
    expect(await hub()).toContain(a.id);
    expect((await t.req('GET', `/v1/support/articles/${a.id}`)).json().body).toEqual(['Please rebook if you are unwell.']);
    // A treatment links to it: archiving is refused until the link changes.
    await t.db.query(`UPDATE services SET suitability_article = $1 WHERE id = 'svc_hifu'`, [a.id]);
    expect((await t.req('POST', `/v1/staff/articles/${a.id}/archive`, owner, { version: pub.version })).statusCode).toBe(409);
    await t.db.query(`UPDATE services SET suitability_article = NULL WHERE id = 'svc_hifu'`);
    await t.req('POST', `/v1/staff/articles/${a.id}/archive`, owner, { version: pub.version });
    expect(await hub()).not.toContain(a.id);
    expect((await t.req('GET', `/v1/support/articles/${a.id}`)).statusCode).toBe(404);
  });
});

describe('settings change app behaviour without a rebuild (STF-17/31/32/34)', () => {
  it('rules: versioned, audited, owner-only; in-app booking stays off; saved values drop the Sample badge', async () => {
    const t = await opsSetup();
    const owner = await t.signIn(...OWNER, 'Owner');
    const editor = await t.signIn(...EDITOR, 'Editor');
    const boot = (await t.req('GET', '/v1/settings')).json();
    const pick = ({ bookingMode, deposit, freeChangeHours, lateCancelOutcome, lateChangeOutcome, noShowOutcome, slotHoldMinutes, slotHoldWarningMinutes, paymentMethods, financingLine, consultation, secondApprover, ratingLine, deletionGraceDays, reminderSender, reminderHours, quietHours }: Record<string, unknown>) => ({
      bookingMode, deposit, freeChangeHours, lateCancelOutcome, lateChangeOutcome, noShowOutcome, slotHoldMinutes, slotHoldWarningMinutes, paymentMethods, financingLine, consultation, secondApprover, ratingLine, deletionGraceDays, reminderSender, reminderHours, quietHours,
    });
    const body = (over: Record<string, unknown> = {}) => ({ version: boot.version, settings: { ...pick(boot.settings), ...over }, features: { legacyMembership: true } });
    expect((await t.req('PUT', '/v1/staff/settings/rules', editor, body())).json().error.missingPermission).toBe('rules.manage');
    expect((await t.req('PUT', '/v1/staff/settings/rules', owner, body({ bookingMode: 'inapp' }))).statusCode).toBe(409);
    // ST-12 / D-QA-04: card payments are always on.
    // NG-API-9 (D-N12-C1): a business refusal is 409 with the server's sentence.
    const cardOff = await t.req('PUT', '/v1/staff/settings/rules', owner, body({ paymentMethods: { ...boot.settings.paymentMethods, card: false } }));
    expect(cardOff.statusCode).toBe(409);
    expect(cardOff.json().error).toMatchObject({ code: 'conflict', message: 'Card payments are always on.' });
    const res = (await t.req('PUT', '/v1/staff/settings/rules', owner, body({ freeChangeHours: 36 }))).json();
    expect(res.version).toBe(boot.version + 1);
    const after = (await t.req('GET', '/v1/settings')).json();
    expect(after).toMatchObject({ settings: { freeChangeHours: 36, sample: false }, features: { legacyMembership: true } });
    // Someone else's older copy can't overwrite this.
    expect((await t.req('PUT', '/v1/staff/settings/rules', owner, body({ freeChangeHours: 12 }))).statusCode).toBe(409);
    const audit = await t.db.query<{ field: string }>(`SELECT field FROM audit_entries WHERE item = 'settings' ORDER BY id`);
    expect(audit.map((a) => a.field)).toEqual(expect.arrayContaining(['settings.freeChangeHours', 'features.legacyMembership']));
  });

  it('pay before booking (STF-46): owner-only, versioned, validated; never on without a real way to pay', async () => {
    const t = await opsSetup();
    const owner = await t.signIn(...OWNER, 'Owner');
    const editor = await t.signIn(...EDITOR, 'Editor');
    const desk = await t.signIn(...DESK, 'Front desk');
    const boot = (await t.req('GET', '/v1/settings')).json();
    // 0021: the clinic's answers (D-QA-54), still off until the Owner switches it on.
    expect(boot.settings.prepay).toMatchObject({ enabled: false, amountCAD: 25, financingMinCAD: 500, remindUnbookedDays: 1, etransfer: { enabled: true, email: 'nanobeauty7@gmail.com', gate: 'none', expireDays: 1 } });
    const base = { ...boot.settings.prepay, etransfer: { ...boot.settings.prepay.etransfer, email: 'payments@nanobeauty.ca' } };
    type P = typeof base;
    const put = (token: string, over: Partial<P> = {}, version = boot.version) => t.req('PUT', '/v1/staff/settings/prepay', token, { version, prepay: { ...base, ...over } });
    for (const who of [editor, desk]) {
      const res = await put(who);
      expect(res.statusCode).toBe(403);
      expect(res.json().error.missingPermission).toBe('rules.manage');
    }
    const refused = async (over: Partial<P>, field: string, code = 'validation_failed') => {
      const res = await put(owner, over);
      expect(res.statusCode).toBe(422);
      expect(res.json().error).toMatchObject({ code, field });
    };
    await refused({ etransfer: { ...base.etransfer, email: null } }, 'prepay.etransfer.email');
    await refused({ etransfer: { ...base.etransfer, email: '  ' } }, 'prepay.etransfer.email');
    await refused({ etransfer: { ...base.etransfer, email: 'not-an-email' } }, 'prepay.etransfer.email');
    await refused({ amountCAD: 0 }, 'prepay.amountCAD');
    await refused({ amountCAD: -5 }, 'prepay.amountCAD');
    // NANO-17: financingMinCAD is accepted and ignored (an older STF-46); the Pay over time amounts are checked.
    await refused({ financing: { ...base.financing, offerFromCAD: -1 } }, 'prepay.financing.offerFromCAD');
    await refused({ financing: { ...base.financing, highlightFromCAD: 10_001 } }, 'prepay.financing.highlightFromCAD');
    await refused({ etransfer: { ...base.etransfer, expireDays: 0 } }, 'prepay.etransfer.expireDays');
    await refused({ remindUnbookedDays: 0 }, 'prepay.remindUnbookedDays');
    // Dev provider only and no e-Transfer: nothing real to pay with.
    const noEtransfer = { etransfer: { ...base.etransfer, enabled: false, email: null } };
    await refused({ ...noEtransfer, enabled: true }, 'prepay.enabled', 'NO_PAYMENT_METHOD');
    expect((await t.req('GET', '/v1/settings')).json().version).toBe(boot.version);
    // Off with no e-Transfer is fine; on with e-Transfer + email is fine (e-Transfer-only prepay).
    const off = await put(owner, noEtransfer);
    expect(off.statusCode).toBe(200);
    const on = await put(owner, { enabled: true, amountCAD: 49.999 }, off.json().version);
    expect(on.statusCode).toBe(200);
    expect((await t.req('GET', '/v1/settings')).json().settings.prepay).toMatchObject({ enabled: true, amountCAD: 50, etransfer: { email: 'payments@nanobeauty.ca' } });
    // Someone else's older copy can't overwrite it.
    expect((await put(owner, { amountCAD: 60 }, off.json().version)).statusCode).toBe(409);
    // A live provider (Stripe, phase 7) is a real way to pay on its own.
    t.dev.integrations.payments = { ...t.dev.integrations.payments, live: true };
    expect((await put(owner, { ...noEtransfer, enabled: true }, on.json().version)).statusCode).toBe(200);
    const audit = await t.db.query<{ field: string }>(`SELECT field FROM audit_entries WHERE item = 'settings' ORDER BY id`);
    expect(audit.map((a) => a.field)).toContain('settings.prepay');
  });

  it('gift settings keep presets inside the custom range; expiry stays locked off', async () => {
    const t = await opsSetup();
    const owner = await t.signIn(...OWNER, 'Owner');
    const v = await settingsVersion(t);
    const gift = { presetsCAD: [50, 100], customRangeCAD: [25, 300], expiry: null, designs: ['thanks'] };
    expect((await t.req('PUT', '/v1/staff/settings/gifts', owner, { version: v, gift: { ...gift, presetsCAD: [400] }, giftRefundDays: 14 })).statusCode).toBe(400);
    expect((await t.req('PUT', '/v1/staff/settings/gifts', owner, { version: v, gift, giftRefundDays: 14 })).statusCode).toBe(200);
    expect((await t.req('GET', '/v1/settings')).json().settings.gift).toEqual(gift);
  });

  it('home layout: at most two published offers, in order; ended ones can’t be chosen', async () => {
    const t = await opsSetup();
    const owner = await t.signIn(...OWNER, 'Owner');
    const editor = await t.signIn(...EDITOR, 'Editor');
    const view = (await t.req('GET', '/v1/staff/home-layout', editor)).json();
    const ids = view.candidates.map((c: { id: string }) => c.id);
    expect(ids.length).toBeGreaterThanOrEqual(2);
    expect((await t.req('PUT', '/v1/staff/home-layout', owner, { version: view.version, offers: [ids[0], ids[1], ids[0]], ratingLine: false })).statusCode).toBe(400);
    expect((await t.req('PUT', '/v1/staff/home-layout', owner, { version: view.version, offers: ['cmp_nope'], ratingLine: false })).statusCode).toBe(409);
    const homeIds = async () => (await t.req('GET', '/v1/content/home')).json().offers.map((o: { id: string }) => o.id);
    const before = await homeIds();
    // NG-ST-16: Save draft never goes live by itself.
    const saved = homeLayoutViewSchema.parse((await t.req('PUT', '/v1/staff/home-layout', owner, { version: view.version, offers: [ids[1], ids[0]], ratingLine: true })).json());
    expect(saved).toMatchObject({ offers: view.offers, draft: { offers: [ids[1], ids[0]], ratingLine: true }, version: view.version });
    expect(await homeIds()).toEqual(before);
    expect((await t.req('GET', '/v1/settings')).json().settings.ratingLine.on).toBe(false);
    // Only an Owner publishes; then customers see it and the draft is gone.
    expect((await t.req('POST', '/v1/staff/home-layout/publish', editor, { version: saved.version })).statusCode).toBe(403);
    const live = homeLayoutViewSchema.parse((await t.req('POST', '/v1/staff/home-layout/publish', owner, { version: saved.version })).json());
    expect(live).toMatchObject({ offers: [ids[1], ids[0]], draft: null });
    expect(live.version).toBeGreaterThan(view.version);
    expect(await homeIds()).toEqual([ids[1], ids[0]]);
    expect((await t.req('GET', '/v1/settings')).json().settings.ratingLine.on).toBe(true);
    expect((await t.req('POST', '/v1/staff/home-layout/publish', owner, { version: live.version })).statusCode).toBe(409); // nothing to publish
  });

  it('NG-ST-24 c: closure check counts visits before saving; Today shows that day', async () => {
    const t = await opsSetup();
    const owner = await t.signIn(...OWNER, 'Owner');
    const [c] = await t.db.query<{ id: string }>('SELECT id FROM customers WHERE phone_e164 = $1', [OWNER[1]]);
    for (const [ref, at] of [['FR-C1', '2026-10-24T17:00:00Z'], ['FR-C2', '2026-10-24T20:00:00Z']]) {
      await t.db.query(
        `INSERT INTO visits (customer_id, external_ref, source, service_name, starts_at, status, synced_at, first_seen_at) VALUES ($1, $2, 'fresha_sync', 'HIFU', $3, 'confirmed', $4, $4)`,
        [c!.id, ref, at, new Date(t.clock.t).toISOString()],
      );
    }
    const before = (await t.req('GET', '/v1/settings')).json().settings.clinicHours;
    const check = (await t.req('GET', '/v1/staff/settings/clinic/closure-check?dates=2026-10-24', owner)).json();
    expect(check).toEqual({ count: 2, days: ['2026-10-24'], label: '2 visits are booked on 24 Oct. Closing doesn’t cancel them; contact each client first.' });
    expect((await t.req('GET', '/v1/settings')).json().settings.clinicHours).toEqual(before); // nothing saved
    const day = (await t.req('GET', '/v1/staff/today?date=2026-10-24', owner)).json();
    expect(day.visits).toHaveLength(2);
  });

  it('R4-STF-11: STF-27 counts every past visit, not just the 20 listed', async () => {
    const t = await opsSetup();
    const owner = await t.signIn(...OWNER, 'Owner');
    await t.signIn(...EDITOR, 'Editor');
    const [c] = await t.db.query<{ id: string }>('SELECT id FROM customers WHERE phone_e164 = $1', [EDITOR[1]]);
    for (let i = 0; i < 25; i++) {
      await t.db.query(
        `INSERT INTO visits (customer_id, external_ref, source, service_name, starts_at, status, synced_at, first_seen_at) VALUES ($1, $2, 'fresha_sync', 'HIFU', $3, 'completed', $3, $3)`,
        [c!.id, `FR-P${i}`, new Date(t.clock.t - (i + 1) * 86_400_000).toISOString()],
      );
    }
    const p = (await t.req('GET', `/v1/staff/customers/${c!.id}`, owner)).json();
    expect(p.visits).toHaveLength(20);
    expect(p.pastVisitCount).toBe(25);
  });

  it('NG-ST-16: an Editor’s Home layout goes through approval', async () => {
    const t = await opsSetup();
    const owner = await t.signIn(...OWNER, 'Owner');
    const editor = await t.signIn(...EDITOR, 'Editor');
    const view = homeLayoutViewSchema.parse((await t.req('GET', '/v1/staff/home-layout', editor)).json());
    const pick = [view.candidates[0]!.id];
    expect((await t.req('PUT', '/v1/staff/home-layout', editor, { version: view.version, offers: pick, ratingLine: false })).statusCode).toBe(200);
    const sent = homeLayoutViewSchema.parse((await t.req('POST', '/v1/staff/home-layout/submit', editor, { version: view.version })).json());
    expect(sent.waitingApprovalId).toBeTruthy();
    expect((await t.req('GET', '/v1/content/home')).json().offers.map((o: { id: string }) => o.id)).not.toEqual(pick);
    const [note] = await t.db.query<{ data: Record<string, string> }>(`SELECT data FROM notifications WHERE template = 'NTF-12.approval_needed'`);
    expect(note!.data).toMatchObject({ approvalId: sent.waitingApprovalId, item: 'Home' });
    expect((await t.req('POST', `/v1/staff/approvals/${sent.waitingApprovalId}/decide`, owner, { decision: 'approve' })).statusCode).toBe(200);
    expect((await t.req('GET', '/v1/content/home')).json().offers.map((o: { id: string }) => o.id)).toEqual(pick);
  });
});

describe('front desk operations (STF-23–30)', () => {
  async function seedRequest(t: Awaited<ReturnType<typeof opsSetup>>, customer: string, hoursAhead: number) {
    const [c] = await t.db.query<{ id: string }>('SELECT id FROM customers WHERE phone_e164 = $1', [customer]);
    const [v] = await t.db.query<{ id: string }>(
      `INSERT INTO visits (customer_id, external_ref, source, service_name, starts_at, status, synced_at, first_seen_at) VALUES ($1, 'FR-1', 'fresha_sync', 'HIFU', $2, 'confirmed', $3, $3) RETURNING id`,
      [c!.id, new Date(t.clock.t + hoursAhead * 3600_000).toISOString(), new Date(t.clock.t).toISOString()],
    );
    const [r] = await t.db.query<{ id: string }>(
      `INSERT INTO visit_requests (reference, visit_id, customer_id, type, message, status, idempotency_key, created_at, updated_at) VALUES ('NB-R1', $1, $2, 'cancel', 'Sick', 'submitted', 'k1', $3, $3) RETURNING id`,
      [v!.id, c!.id, new Date(t.clock.t).toISOString()],
    );
    return { customerId: c!.id, requestId: r!.id };
  }

  it('request detail shows the late rule and the Fresha instruction; transition is audited', async () => {
    const t = await opsSetup();
    await t.signIn(...CUSTOMER);
    const desk = await t.signIn(...DESK, 'Front desk');
    const { requestId } = await seedRequest(t, CUSTOMER[1], 10);
    const today = (await t.req('GET', '/v1/staff/today', desk)).json();
    expect(today).toMatchObject({ bookingMode: 'handoff', synced: false });
    expect(today.requests[0]).toMatchObject({ id: requestId, late: true, type: 'cancel' });
    const detail = (await t.req('GET', `/v1/staff/requests/${requestId}`, desk)).json();
    expect(detail.late).toBe(true);
    expect(detail).toMatchObject({ lateRule: 'Inside the free-change window (24 h)', lateRuleDetail: expect.stringMatching(/^Late-cancel rule from Rules: /) });
    // R5-STF-1 / D-QA-39: staff see the full number and can call it.
    expect(detail.customer).toMatchObject({ phone: '(604) 555-0123', phoneE164: '+16045550123' });
    expect((await t.req('POST', `/v1/staff/requests/${requestId}/transition`, desk, { to: 'approved' })).statusCode).toBe(200);
    expect((await t.req('POST', `/v1/staff/requests/${requestId}/transition`, desk, { to: 'done' })).statusCode).toBe(200);
  });

  it('NG-ST-9: Today lists only today’s visits that are still on', async () => {
    const t = await opsSetup();
    await t.signIn(...CUSTOMER);
    const desk = await t.signIn(...DESK, 'Front desk');
    const [c] = await t.db.query<{ id: string }>('SELECT id FROM customers WHERE phone_e164 = $1', [CUSTOMER[1]]);
    const add = (ref: string, hoursAhead: number, status: string) =>
      t.db.query(`INSERT INTO visits (customer_id, external_ref, source, service_name, starts_at, status, synced_at, first_seen_at) VALUES ($1, $2, 'fresha_sync', 'HIFU', $3, $4, $5, $5)`, [
        c!.id,
        ref,
        new Date(t.clock.t + hoursAhead * 3600_000).toISOString(),
        status,
        new Date(t.clock.t).toISOString(),
      ]);
    // The clock is 10:00 clinic time: +1 h and +2 h are today, +24 h is tomorrow.
    await add('FR-on', 1, 'confirmed');
    await add('FR-off', 2, 'cancelled');
    await add('FR-tomorrow', 24, 'confirmed');
    const today = (await t.req('GET', '/v1/staff/today', desk)).json();
    expect(today.visits.map((v: { status: string }) => v.status)).toEqual(['confirmed']);
  });

  it('NG-ST-11: the inbox is filtered and paged by the server; an old waiting question is never cut off', async () => {
    const t = await opsSetup();
    await t.signIn(...CUSTOMER);
    const desk = await t.signIn(...DESK, 'Front desk');
    const [c] = await t.db.query<{ id: string }>('SELECT id FROM customers WHERE phone_e164 = $1', [CUSTOMER[1]]);
    const at = (minutesAgo: number) => new Date(t.clock.t - minutesAgo * 60_000).toISOString();
    await t.db.query(`INSERT INTO support_questions (reference, customer_id, topic, channel, message, status, idempotency_key, created_at) VALUES ('SUP-OLD', $1, 'Laser', 'app', 'Old one', 'waiting', 'q-old', $2)`, [c!.id, at(100_000)]);
    await t.db.query(
      `INSERT INTO support_questions (reference, customer_id, topic, channel, message, status, idempotency_key, created_at)
       SELECT 'SUP-' || n, $1, 'Facials', 'app', 'Question ' || n, 'new', 'q-' || n, $2::timestamptz - n * interval '1 minute' FROM generate_series(1, 120) AS n`,
      [c!.id, at(0)],
    );
    const page = async (q: string) => inboxPageSchema.parse((await t.req('GET', `/v1/staff/inbox?${q}`, desk)).json());
    const first = await page('status=new');
    expect(first.items).toHaveLength(50);
    expect(first.total).toBe(120);
    expect(first.next).not.toBeNull();
    const second = await page(`status=new&before=${encodeURIComponent(first.next!)}`);
    expect(second.items[0]!.reference).toBe('SUP-51');
    expect(new Set([...first.items, ...second.items].map((i) => i.id)).size).toBe(100);
    const waiting = await page('status=waiting');
    expect(waiting.items.map((i) => i.reference)).toEqual(['SUP-OLD']);
    expect(waiting.next).toBeNull();
  });

  it('R5-STF-1: customer search and profile show the full phone (Front desk only) and only real value', async () => {
    const t = await opsSetup();
    const customer = await t.signIn(...CUSTOMER);
    await t.req('PUT', '/v1/me/profile', customer, { firstName: 'Maria', lastName: 'Lopez', email: null });
    const desk = await t.signIn(...DESK, 'Front desk');
    const rows = (await t.req('GET', '/v1/staff/customers?q=maria', desk)).json();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ phone: '(604) 555-0123', phoneE164: '+16045550123' });
    expect((await t.req('GET', '/v1/staff/customers?q=0123', desk)).json()).toHaveLength(1);
    // Staff accounts don't show up as customers.
    expect((await t.req('GET', '/v1/staff/customers?q=frontdesk', desk)).json()).toHaveLength(0);
    const profile = (await t.req('GET', `/v1/staff/customers/${rows[0].id}`, desk)).json();
    expect(profile).toMatchObject({ name: 'Maria Lopez', value: [], visits: [], offers: false });
    expect(profile).toMatchObject({ phone: '(604) 555-0123', phoneE164: '+16045550123' });
    // Editors never reach the client's number.
    const editor = await t.signIn(...EDITOR, 'Editor');
    expect((await t.req('GET', '/v1/staff/customers?q=maria', editor)).statusCode).toBe(403);
    expect((await t.req('GET', `/v1/staff/customers/${rows[0].id}`, editor)).statusCode).toBe(403);
  });

  it('R5-DEV-3: the profile carries the last message id for inbox roles, null without inbox.manage', async () => {
    const t = await opsSetup();
    const customer = await t.signIn(...CUSTOMER);
    await t.req('PUT', '/v1/me/profile', customer, { firstName: 'Maria', lastName: 'Lopez', email: null });
    const desk = await t.signIn(...DESK, 'Front desk');
    const [c] = await t.db.query<{ id: string }>(`SELECT id FROM customers WHERE phone_e164 = $1`, [CUSTOMER[1]]);
    const [q] = await t.db.query<{ id: string }>(
      `INSERT INTO support_questions (reference, customer_id, topic, channel, message, status, idempotency_key, created_at) VALUES ('SUP-1', $1, 'Laser', 'app', 'Thanks, see you Thursday', 'new', 'q-1', now()) RETURNING id`,
      [c!.id],
    );
    const profile = customerProfileSchema.parse((await t.req('GET', `/v1/staff/customers/${c!.id}`, desk)).json());
    expect(profile).toMatchObject({ lastMessage: 'Thanks, see you Thursday', lastMessageId: q!.id });
    await t.db.query(`DELETE FROM role_permissions WHERE role = 'Front desk' AND permission = 'inbox.manage'`);
    try {
      expect(customerProfileSchema.parse((await t.req('GET', `/v1/staff/customers/${c!.id}`, desk)).json())).toMatchObject({ lastMessage: null, lastMessageId: null });
    } finally {
      await t.db.query(`INSERT INTO role_permissions (role, permission) VALUES ('Front desk', 'inbox.manage') ON CONFLICT DO NOTHING`);
    }
  });

  it('inbox reply goes out by text, lands in the customer inbox, and a failed send is shown as failed', async () => {
    const t = await opsSetup();
    const customer = await t.signIn(...CUSTOMER);
    const desk = await t.signIn(...DESK, 'Front desk');
    await t.req('POST', '/v1/support/questions', customer, { topic: 'Unwanted hair', channel: 'text', message: 'Is laser OK for tanned skin?', idempotencyKey: 'key-0001' });
    const [row] = (await t.req('GET', '/v1/staff/inbox', desk)).json().items;
    expect(row).toMatchObject({ status: 'new', customer: 'Client', about: null });
    // NG-BV-12: a question asked from a visit keeps its reference for the clinic (STF-29 / STF-30).
    await t.req('POST', '/v1/support/questions', customer, { topic: 'This visit', channel: 'text', message: 'Can I move it?', reference: 'NB-20418', idempotencyKey: 'key-0002' });
    const about = (await t.req('GET', '/v1/staff/inbox', desk)).json().items.find((i: { about: string | null }) => i.about);
    expect(about).toMatchObject({ topic: 'This visit', about: 'NB-20418' });
    expect((await t.req('GET', `/v1/staff/inbox/${about.id}`, desk)).json()).toMatchObject({ about: 'NB-20418' });
    expect((await t.req('POST', '/v1/support/questions', customer, { topic: 'x', channel: 'text', message: 'Bad ref', reference: '<script>', idempotencyKey: 'key-0003' })).statusCode).toBe(400);
    const reply = { message: 'Yes, after a patch test.', channel: 'text', idempotencyKey: 'reply-0001' };
    const thread = (await t.req('POST', `/v1/staff/inbox/${row.id}/replies`, desk, reply)).json();
    expect(thread).toMatchObject({ status: 'waiting', replies: [{ delivery: 'sent', channel: 'text' }] });
    // Same key again: no second message.
    expect((await t.req('POST', `/v1/staff/inbox/${row.id}/replies`, desk, reply)).json().replies).toHaveLength(1);
    expect(t.dev.outbox.filter((m) => m.template === 'NTF-10.support_reply')).toHaveLength(1);
    const inbox = (await t.req('GET', '/v1/me/inbox', customer)).json();
    expect(JSON.stringify(inbox)).toContain('New reply from Nano Beauty');

    t.clock.t += 1000;
    const send = t.dev.integrations.messages.send;
    t.dev.integrations.messages.send = async () => {
      throw new Error('down');
    };
    const failed = (await t.req('POST', `/v1/staff/inbox/${row.id}/replies`, desk, { ...reply, idempotencyKey: 'reply-0002' })).json();
    t.dev.integrations.messages.send = send;
    expect(failed.replies[1].delivery).toBe('failed');
    expect((await t.req('PUT', `/v1/staff/inbox/${row.id}/status`, desk, { status: 'done' })).json().status).toBe('done');
  });
});

describe('push composer and reports (STF-35/37)', () => {
  it('push goes only to opted-in customers; nobody opted in = refused', async () => {
    const t = await opsSetup();
    const owner = await t.signIn(...OWNER, 'Owner');
    const customer = await t.signIn(...CUSTOMER);
    const msg = { text: 'Winter glow is back: 20% off facials.', opens: '/offers/cmp_halloween', sendAt: null, idempotencyKey: 'push-0001' };
    expect((await t.req('POST', '/v1/staff/push', owner, msg)).statusCode).toBe(409);
    await t.req('POST', '/v1/me/consents', customer, { terms: true, transactional: true, marketing: true });
    expect((await t.req('GET', '/v1/staff/push', owner)).json().audience).toBe(1);
    // ST-4: "Schedule" with no time or a past time is refused, never sent now.
    expect((await t.req('POST', '/v1/staff/push', owner, { ...msg, scheduled: true, idempotencyKey: 'push-0002' })).statusCode).toBe(400);
    const past = new Date(t.clock.t - 3600_000).toISOString();
    const pastRes = await t.req('POST', '/v1/staff/push', owner, { ...msg, scheduled: true, sendAt: past, idempotencyKey: 'push-0003' });
    expect(pastRes.statusCode).toBe(409); // NG-API-9: a past time is a business refusal, not malformed input
    expect(pastRes.json().error).toMatchObject({ code: 'conflict', message: 'Choose a send time in the future.' });
    const far = new Date(t.clock.t + 120 * 24 * 3600_000).toISOString();
    expect((await t.req('POST', '/v1/staff/push', owner, { ...msg, scheduled: true, sendAt: far, idempotencyKey: 'push-0004' })).json().error).toMatchObject({ code: 'conflict', message: 'Choose a send time within the next 90 days.' });
    const p =(await t.req('POST', '/v1/staff/push', owner, msg)).json();
    expect(p).toMatchObject({ status: 'scheduled', audienceCount: 1 });
    expect((await t.req('POST', '/v1/staff/push', owner, msg)).json().id).toBe(p.id);
    expect((await t.req('POST', `/v1/staff/push/${p.id}/cancel`, owner, { version: p.version })).json().status).toBe('cancelled');
    await t.req('POST', '/v1/me/consents', customer, { terms: true, transactional: true, marketing: false });
    expect((await t.req('GET', '/v1/staff/push', owner)).json().audience).toBe(0);
  });

  it('R4-SEL-5: publishing an older profile draft keeps later service edits', async () => {
    const t = await opsSetup();
    const owner = await t.signIn(...OWNER, 'Owner');
    await t.db.query(`UPDATE professionals SET profile_consent = true WHERE id = 'stf_maria'`);
    const p = await t.entity(owner, 'professionals', 'stf_maria');
    const base = (p.live?.services as string[] | undefined) ?? [];
    // The profile draft is saved first, with the services as they were.
    const saved = entitySchema.parse((await t.req('PUT', '/v1/staff/professionals/stf_maria/draft', owner, { version: p.version, draft: { ...p.draft, services: base } })).json());
    // Later, a service editor adds Maria to another treatment and publishes it.
    const [other] = await t.db.query<{ id: string }>(`SELECT id FROM services WHERE NOT ('stf_maria' = ANY(professionals)) AND status = 'live' LIMIT 1`);
    await t.db.query(`UPDATE services SET professionals = array_append(professionals, 'stf_maria') WHERE id = $1`, [other!.id]);
    expect((await t.req('POST', '/v1/staff/professionals/stf_maria/publish', owner, { version: saved.version })).json().outcome).toBe('published');
    const [after] = await t.db.query<{ professionals: string[] }>('SELECT professionals FROM services WHERE id = $1', [other!.id]);
    expect(after!.professionals).toContain('stf_maria');
  });

  it('reports use real counts and say which metrics aren’t measured', async () => {
    const t = await opsSetup();
    const owner = await t.signIn(...OWNER, 'Owner');
    const desk = await t.signIn(...DESK, 'Front desk');
    expect((await t.req('GET', '/v1/staff/reports', desk)).statusCode).toBe(403);
    const r = (await t.req('GET', '/v1/staff/reports?period=this_month', owner)).json();
    expect(r).toMatchObject({ bookingsStarted: { value: 0, unavailable: null }, bookingsCompleted: { value: null }, giftCards: { count: 0, cents: 0 } });
    expect(r.bookingsCompleted.unavailable).toMatch(/Fresha/);
    for (const c of r.campaigns) expect(c.views.value).toBeNull();
    // R4-SEL-11: the gift-card tile is money sold; its change is the number sold.
    const [me] = await t.db.query<{ id: string }>('SELECT id FROM customers WHERE phone_e164 = $1', [OWNER[1]]);
    const at = new Date(t.clock.t - 3600_000).toISOString();
    const lastMonth = new Date(Date.parse(r.from) - 28 * 86_400_000).toISOString(); // inside the month-to-date comparison window
    for (const [ref, cents, paid] of [['NB-G1', 15000, at], ['NB-G2', 20000, at], ['NB-G0', 5000, lastMonth]] as const) {
      await t.db.query(
        `INSERT INTO orders (reference, customer_id, kind, gift, amount_cents, status, idempotency_key, created_at, paid_at) VALUES ($1, $2, 'gift', '{}', $3, 'paid', $1, $4, $4)`,
        [ref, me!.id, cents, paid],
      );
    }
    const after = (await t.req('GET', '/v1/staff/reports?period=this_month', owner)).json();
    expect(after.tiles.find((x: { key: string }) => x.key === 'giftCards')).toMatchObject({ unit: 'cents', value: 35000, countDelta: 1 });
  });
});

describe('gift-card staff actions (STF-18)', () => {
  async function paidGift(t: Awaited<ReturnType<typeof opsSetup>>, buyer: string) {
    const o = (await t.req('POST', '/v1/orders', buyer, { kind: 'gift', gift: { design: 'birthday', amountCents: 10000, recipientName: 'Sara', recipientPhone: '6045550177', message: null, sendAt: null }, idempotencyKey: 'order-key-1' })).json();
    const a = (await t.req('POST', `/v1/orders/${o.id}/attempts`, buyer, { method: 'card', idempotencyKey: 'attempt-key-1' })).json();
    await t.req('POST', `/v1/payments/attempts/${a.id}/confirm`, buyer, { paymentToken: 'tok_visa' });
    const [g] = await t.db.query<{ id: string }>(`SELECT id FROM wallet_instruments WHERE kind = 'gift_card'`);
    return g!.id;
  }

  it('change recipient sends a new code; void refunds the unused value and stops the card', async () => {
    const t = await opsSetup();
    const buyer = await t.signIn(...CUSTOMER);
    const desk = await t.signIn(...DESK, 'Front desk');
    const owner = await t.signIn(...OWNER, 'Owner');
    const id = await paidGift(t, buyer);
    const before = (await t.req('GET', `/v1/staff/gifts/${id}`, desk)).json();
    expect(before).toMatchObject({ delivery: 'sent', remainingCents: 10000, refundableCents: 10000, claimed: false });
    // A reason is required, and staff can't redirect a card to their own number.
    expect((await t.req('POST', `/v1/staff/gifts/${id}/recipient`, desk, { idempotencyKey: 'gift-act-00', recipientName: 'Lea', recipientPhone: '6045550188' })).statusCode).toBe(400);
    expect((await t.req('POST', `/v1/staff/gifts/${id}/recipient`, desk, { idempotencyKey: 'gift-act-00', recipientName: 'Me', recipientPhone: DESK[0], reason: 'Wrong number' })).statusCode).toBe(403);
    const changed = (await t.req('POST', `/v1/staff/gifts/${id}/recipient`, desk, { idempotencyKey: 'gift-act-01', recipientName: 'Lea', recipientPhone: '6045550188', reason: 'Buyer asked' })).json();
    expect(changed.recipientName).toBe('Lea');
    expect(changed.reference).not.toBe(before.reference);
    expect(t.dev.outbox.filter((m) => m.template === 'NTF-07.gift_received').map((m) => m.to)).toEqual(['+16045550177', '+16045550188']);
    // Front desk can't void; void needs a reason.
    expect((await t.req('POST', `/v1/staff/gifts/${id}/void`, desk, { idempotencyKey: 'gift-act-02', reason: 'Lost' })).json().error.missingPermission).toBe('giftcard.void');
    expect((await t.req('POST', `/v1/staff/gifts/${id}/void`, owner, { idempotencyKey: 'gift-act-02' })).statusCode).toBe(400);
    const voided = (await t.req('POST', `/v1/staff/gifts/${id}/void`, owner, { idempotencyKey: 'gift-act-02', reason: 'Bought by mistake', refund: true })).json();
    expect(voided).toMatchObject({ voided: true, remainingCents: 0, refundableCents: 0 });
    const [refund] = await t.db.query<{ amount_cents: number; status: string }>('SELECT amount_cents, status FROM refunds');
    expect(refund).toMatchObject({ amount_cents: 10000, status: 'succeeded' });
    // Old and new codes no longer work, and nothing can be redeemed.
    expect((await t.req('POST', `/v1/staff/gifts/${id}/resend`, desk, { idempotencyKey: 'gift-act-03' })).statusCode).toBe(409);
  });
});

// ---------- NANO-13 phase 4 (QA round 3) ----------

const pkgDraft = (over: Record<string, unknown> = {}) => ({
  name: 'Winter glow x3',
  serviceId: 'svc_hifu',
  sessions: 3,
  priceCents: 90000,
  regularCents: 105000,
  validityMonths: 12,
  terms: ['Valid 12 months'],
  visibility: 'live',
  photo: null,
  ...over,
});

describe('NANO-13 phase 4: staff editors tell the truth about what is missing', () => {
  it('NG-ST-17: a package priced at or above its regular value can’t be published, and the field is named (N-STF-6)', async () => {
    const t = await opsSetup();
    const owner = await t.signIn(...OWNER, 'Owner');
    const created = entitySchema.parse((await t.req('POST', '/v1/staff/packages', owner, { draft: pkgDraft({ priceCents: 150000, regularCents: 140000 }) })).json());
    expect(created.missing).toContain('Price must be lower than regular value');
    expect(created.missingFields).toContain('regularCents');
    const res = await t.req('POST', `/v1/staff/packages/${created.id}/publish`, owner, { version: created.version });
    expect(res.statusCode).toBe(409);
    expect(res.json().error.message).toMatch(/Price must be lower than regular value/);
  });

  it('N-STF-6: a campaign without eligible treatments, or ending before it starts, names those fields', async () => {
    const t = await opsSetup();
    const owner = await t.signIn(...OWNER, 'Owner');
    const draft = {
      placement: { home: false, push: false },
      template: 'own',
      eyebrow: 'Winter',
      title: 'Winter glow',
      summary: null,
      body: null,
      photo: null,
      startsAt: '2026-11-30T17:00:00Z',
      endsAt: '2026-11-01T17:00:00Z',
      audience: 'all',
      eligible: [],
      terms: ['One per person'],
      cta: { label: 'See treatments', href: '/treatments' },
      fallback: { label: 'See treatments', href: '/treatments' },
    };
    const c = entitySchema.parse((await t.req('POST', '/v1/staff/campaigns', owner, { draft })).json());
    expect(c.missing).toEqual(expect.arrayContaining(['Pick eligible treatments', 'Ends before it starts']));
    expect(c.missingFields).toEqual(expect.arrayContaining(['eligible', 'endsAt']));
  });

  it('N-SEL-8: a taken promo code names what already uses it', async () => {
    const t = await opsSetup();
    const owner = await t.signIn(...OWNER, 'Owner');
    const draft = { code: 'WINTER26', description: 'Winter 2026', discount: { type: 'percent', value: 10 }, appliesTo: 'all:any', appliesLabel: 'Anything', campaignId: null, startsAt: null, endsAt: null, totalLimit: null, perPerson: 1 };
    expect((await t.req('POST', '/v1/staff/promo-codes', owner, { draft })).statusCode).toBe(200);
    const again = await t.req('POST', '/v1/staff/promo-codes', owner, { draft });
    expect(again.statusCode).toBe(409);
    expect(again.json().error.message).toBe('Already used by “Winter 2026”. Pick another.');
  });

  it('R5-STF-10: promo rows read as on STF-19; an archived package counts its owners (STF-15)', async () => {
    const t = await opsSetup();
    t.clock.t = Date.parse('2026-10-25T17:00:00Z');
    const owner = await t.signIn(...OWNER, 'Owner');
    await t.db.exec(`UPDATE promo_codes SET description = '15% off laser packages' WHERE code = 'GLOW25';`);
    await t.db.exec(`UPDATE promo_codes SET starts_at = '2026-11-27T19:00:00Z' WHERE code = 'BFRIDAY';`);
    await t.db.exec(`UPDATE promo_codes SET used = 61 WHERE code = 'HALLO25';`);
    await t.db.exec(
      `INSERT INTO promo_codes (code, description, applies_to, applies_label, total_limit, used, discount, published_at) VALUES ('HIFU50', '$50 off HIFU', 'service:svc_hifu', '12D HIFU', 50, 50, '{"type":"amount","value":5000}', now());`,
    );
    const list = async (filter: string) => (await t.req('GET', `/v1/staff/promo-codes?filter=${filter}`, owner)).json().map((r: { subtitle: string }) => r.subtitle);
    expect(await list('all')).toEqual(
      expect.arrayContaining(['20% off facials · 38 of 100 used', '15% off laser packages · until 31 Oct', '$20 off first visit · no limit', '25% off packages · starts 27 Nov', '$50 off HIFU · used up (50 of 50)']),
    );
    expect(await list('archived')).toEqual(['Halloween 2025 · 61 used']);

    const created = entitySchema.parse((await t.req('POST', '/v1/staff/packages', owner, { draft: pkg() })).json());
    const live = (await t.req('POST', `/v1/staff/packages/${created.id}/publish`, owner, { version: created.version })).json().entity;
    const [c] = await t.db.query<{ id: string }>('SELECT id FROM customers LIMIT 1');
    await t.db.query(`INSERT INTO wallet_instruments (customer_id, kind, label, source, status, package_id, created_at) VALUES ($1, 'package', 'Winter glow x3', 'purchase', 'active', $2, now())`, [c!.id, created.id]);
    expect((await t.req('POST', `/v1/staff/packages/${created.id}/archive`, owner, { version: live.version })).statusCode).toBe(200);
    const archived = (await t.req('GET', '/v1/staff/packages?filter=archived', owner)).json().find((r: { id: string }) => r.id === created.id);
    expect(archived.subtitle).toMatch(/^Archived \d{1,2} [A-Z][a-z]{2} · 1 owner$/);
  });

  it('NG-ST-8: the editor view carries the campaign’s lifecycle phase', async () => {
    const t = await opsSetup();
    const owner = await t.signIn(...OWNER, 'Owner');
    const list = (await t.req('GET', '/v1/staff/campaigns', owner)).json() as { id: string; phase: string | null }[];
    const live = list.find((c) => c.phase);
    expect(live).toBeTruthy();
    if (!live) return;
    const view = entitySchema.parse((await t.req('GET', `/v1/staff/campaigns/${live.id}`, owner)).json());
    expect(view.phase).toBe(live.phase);
  });
});

describe('NANO-13 phase 4: audit log reads as sentences (NG-ST-14, N-STF-13)', () => {
  it('turns fields and states into verbs', () => {
    expect(auditAction('state', 'draft', 'live', 'published')).toBe('published');
    expect(auditAction('state', 'review', 'draft', 'sent back: fix the price')).toBe('requested changes on');
    expect(auditAction('state', 'archived', 'draft', 'restored')).toBe('restored');
    expect(auditAction('draft.priceCents', '90000', '80000', 'draft saved')).toBe('edited');
  });

  it('drops no-op lines and names the item by its current name', async () => {
    const t = await opsSetup();
    const owner = await t.signIn(...OWNER, 'Owner');
    const created = entitySchema.parse((await t.req('POST', '/v1/staff/packages', owner, { draft: pkgDraft() })).json());
    await t.db.query(
      `INSERT INTO audit_entries (actor_id, actor_roles, item, field, old_value, new_value, reason, device, at) SELECT id, 'Owner', $1, 'state', 'live', 'live', null, 'test', now() FROM customers WHERE phone_e164 = $2`,
      [`package:${created.id}`, OWNER[1]],
    );
    const rows = (await t.req('GET', '/v1/staff/audit?days=365', owner)).json() as { item: string; field: string | null; oldValue: string | null; newValue: string | null; itemName: string | null; action: string }[];
    const mine = rows.filter((r) => r.item === `package:${created.id}`);
    expect(mine.some((r) => r.field === 'state' && r.oldValue === r.newValue)).toBe(false);
    expect(mine[0]!.itemName).toBe('Winter glow x3');
    expect(mine.every((r) => typeof r.action === 'string')).toBe(true);
  });
});

describe('NANO-13 phase 4: settings refusals name the field (NG-ST-5, NG-ST-18)', () => {
  it('gift settings: max below min, unknown designs and no designs are refused with the field', async () => {
    const t = await opsSetup();
    const owner = await t.signIn(...OWNER, 'Owner');
    const v = await settingsVersion(t);
    const gift = { presetsCAD: [50, 100], customRangeCAD: [25, 300], expiry: null, designs: ['thanks'] };
    const range = await t.req('PUT', '/v1/staff/settings/gifts', owner, { version: v, gift: { ...gift, customRangeCAD: [25, 20] }, giftRefundDays: 14 });
    expect(range.statusCode).toBe(400);
    expect(range.json().error).toMatchObject({ message: 'Must be more than the minimum', field: 'gift.customRangeCAD.1' });
    const unknown = await t.req('PUT', '/v1/staff/settings/gifts', owner, { version: v, gift: { ...gift, designs: ['birthday', 'bday'] }, giftRefundDays: 14 });
    expect(unknown.json().error).toMatchObject({ message: 'Unknown design', field: 'gift.designs' });
    const ok = await t.req('PUT', '/v1/staff/settings/gifts', owner, { version: v, gift, giftRefundDays: 14 });
    expect(ok.json().notice).toBe('New purchases use these settings.');
  });
});

describe('NANO-13 phase 4: front desk', () => {
  it('NG-ST-23: a redemption returns a RED- reference, the same one on a retry', async () => {
    const t = await opsSetup();
    const customer = await t.signIn(...CUSTOMER);
    const desk = await t.signIn(...DESK, 'Front desk');
    const owner = await t.signIn(...OWNER, 'Owner');
    const [c] = await t.db.query<{ id: string }>('SELECT id FROM customers WHERE phone_e164 = $1', [CUSTOMER[1]]);
    void customer;
    // Credit the way the clinic issues it (STF-11 adjustment), so the instrument is real.
    expect((await t.req('POST', '/v1/staff/adjustments', owner, { customerId: c!.id, amountCents: 4000, label: 'Late cancellation credit', reason: 'Sample data', idempotencyKey: 'adjust-key-01' })).statusCode).toBe(200);
    const [w] = await t.db.query<{ id: string }>(`SELECT id FROM wallet_instruments WHERE customer_id = $1 AND kind = 'credit'`, [c!.id]);
    const body = { instrumentId: w!.id, amountCents: 1500, idempotencyKey: 'redeem-key-01' };
    const first = await t.req('POST', '/v1/staff/redemptions', desk, body);
    expect(first.statusCode).toBe(200);
    expect(first.json().reference).toMatch(/^RED-\d{4,}$/);
    expect((await t.req('POST', '/v1/staff/redemptions', desk, body)).json().reference).toBe(first.json().reference);
  });

  it('N-STF-22: the inbox searches by customer, topic, message or reference', async () => {
    const t = await opsSetup();
    const customer = await t.signIn(...CUSTOMER);
    const desk = await t.signIn(...DESK, 'Front desk');
    expect((await t.req('POST', '/v1/support/questions', customer, { topic: 'Laser', channel: 'text', message: 'Can I shave before laser?', idempotencyKey: 'q-key-0001' })).statusCode).toBe(200);
    expect((await t.req('POST', '/v1/support/questions', customer, { topic: 'Gift card', channel: 'text', message: 'Where is my code?', idempotencyKey: 'q-key-0002' })).statusCode).toBe(200);
    const hits = (await t.req('GET', '/v1/staff/inbox?status=all&q=shave', desk)).json();
    expect(hits.items.map((i: { topic: string }) => i.topic)).toEqual(['Laser']);
    expect(hits.total).toBe(1);
  });

  it('NG-ST-20: an account match that is only partly the same can’t be confirmed', async () => {
    const t = await opsSetup({ sampleLegacy: true });
    const owner = await t.signIn(...OWNER, 'Owner');
    // The sample legacy record for this number is "Maria Chen"; the new account says otherwise.
    await t.signIn(...CUSTOMER);
    await t.db.query(`UPDATE customers SET first_name = 'Jordan', last_name = 'Lee' WHERE phone_e164 = $1`, [CUSTOMER[1]]);
    const [c] = await t.db.query<{ id: string }>('SELECT id FROM customers WHERE phone_e164 = $1', [CUSTOMER[1]]);
    const [m] = await t.db.query<{ id: string }>(
      `INSERT INTO legacy_match_cases (customer_id, reference, status, decision, state) VALUES ($1, 'LM-TEST', 'awaiting_clinic', 'ask_clinic', 'mismatch') RETURNING id`,
      [c!.id],
    );
    const detail = (await t.req('GET', `/v1/staff/match-cases/${m!.id}`, owner)).json();
    expect(detail.fields.map((f: { field: string; verdict: string }) => `${f.field}:${f.verdict}`)).toEqual(['phone:same', 'name:different', 'email:missing', expect.stringMatching(/^balance:/)]);
    expect(detail.partial).toBe(true);
    const res = await t.req('POST', `/v1/staff/match-cases/${m!.id}/resolve`, owner, { outcome: 'confirmed', reason: 'Looks right' });
    expect(res.statusCode).toBe(409);
    expect(res.json().error.message).toBe('Some details differ. Call the client before you match.');
  });
});

describe('NANO-13 phase 4: push and reports', () => {
  it('N-SEL-14: a draft is kept, edited and then scheduled; the list carries segments', async () => {
    const t = await opsSetup();
    const owner = await t.signIn(...OWNER, 'Owner');
    const customer = await t.signIn(...CUSTOMER);
    expect((await t.req('PUT', '/v1/me/preferences', customer, { reminders: true, aftercare: true, marketing: true })).statusCode).toBe(200);
    const draft = (await t.req('POST', '/v1/staff/push', owner, { text: 'Winter glow is back.', opens: '/home', sendAt: null, draft: true, idempotencyKey: 'push-draft-01' })).json();
    expect(draft.status).toBe('draft');
    const sendAt = new Date(Date.parse('2026-10-06T17:00:00Z') + 2 * 86_400_000).toISOString();
    const edited = await t.req('PUT', `/v1/staff/push/${draft.id}`, owner, { text: 'Winter glow is back now.', opens: '/home', sendAt, scheduled: true, version: draft.version });
    expect(edited.json()).toMatchObject({ status: 'scheduled', text: 'Winter glow is back now.' });
    const list = (await t.req('GET', '/v1/staff/push', owner)).json();
    expect(list.audience).toBe(1);
    expect(Array.isArray(list.segments)).toBe(true);
    // A category with no past clients isn't offered as an audience.
    expect(list.segments).toEqual([]);
  });

  it('NG-ST-24 g: reports use clinic-month periods and return four tiles with six bars', async () => {
    const t = await opsSetup();
    const owner = await t.signIn(...OWNER, 'Owner');
    const editor = await t.signIn(...EDITOR, 'Editor');
    void editor;
    const r = (await t.req('GET', '/v1/staff/reports?period=last_month', owner)).json();
    expect(r.period).toBe('last_month');
    expect(r.tiles.map((x: { key: string }) => x.key)).toEqual(['bookingsStarted', 'bookingsCompleted', 'giftCards', 'packages']);
    expect(r.tiles[0].bars).toHaveLength(6);
    expect((await t.req('GET', '/v1/staff/reports?period=week', owner)).statusCode).toBe(400);
  });
});
