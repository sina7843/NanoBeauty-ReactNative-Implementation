import { PREPAY_DEFAULTS, settingsSchema, type Settings } from '@nano/contracts';
import { copyFile, mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { openDb, type Db } from './db';
import { migrate } from './migrate';
import { depositMethods, hasRealPaymentMethod, type ProviderCaps } from './prepay';

const MIGRATIONS = fileURLToPath(new URL('../migrations/', import.meta.url));
const settingsOf = async (db: Db) => (await db.query<{ settings: Settings; version: number }>('SELECT settings, version FROM app_settings WHERE id = 1'))[0]!;

describe('migration 0018_prepay', () => {
  it('applies on a fresh database with prepay off by default and the old deposit amount carried over', async () => {
    const db = await openDb(process.env.TEST_DATABASE_URL);
    try {
      expect(await migrate(db)).toContain('0018_prepay.sql');
      const { settings } = await settingsOf(db);
      expect(settingsSchema.parse(settings).prepay).toEqual(PREPAY_DEFAULTS);
      // `deposit` stays in the row for one release so older apps still parse it.
      expect(settings.deposit).toEqual({ amountCAD: 50, overCAD: 150 });
    } finally {
      await db.close();
    }
  });

  it('applies on a database at 0017, migrating deposit.amountCAD once and keeping existing rows valid', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'nano-mig-'));
    const db = await openDb(process.env.TEST_DATABASE_URL);
    try {
      for (const f of (await readdir(MIGRATIONS)).filter((f) => f.endsWith('.sql') && f < '0018')) await copyFile(join(MIGRATIONS, f), join(dir, f));
      await migrate(db, dir);
      await db.exec(`UPDATE app_settings SET settings = jsonb_set(settings, '{deposit}', '{"amountCAD": 75, "overCAD": 150}') WHERE id = 1;`);
      const before = await settingsOf(db);
      expect((await migrate(db))[0]).toBe('0018_prepay.sql');
      const after = await settingsOf(db);
      expect(after.settings.prepay).toEqual({ ...PREPAY_DEFAULTS, amountCAD: 75 });
      expect(after.version).toBe(before.version + 1);
      // New kinds and the e-Transfer reference rules are in force.
      const [c] = await db.query<{ id: string }>(`INSERT INTO customers (phone_e164) VALUES ('+16045550199') RETURNING id`);
      const [o] = await db.query<{ id: string }>(
        `INSERT INTO orders (reference, customer_id, kind, service_id, service_label, amount_cents, status, idempotency_key, created_at)
         VALUES ('NB-O-1', $1, 'deposit', 'svc_hifu', '12D HIFU · lower face', 5000, 'pending', 'k1', now()) RETURNING id`,
        [c!.id],
      );
      const attempt = (ref: string, key: string) =>
        db.query(
          `INSERT INTO payment_attempts (reference, order_id, method, provider_ref, status, amount_cents, idempotency_key, created_at, updated_at)
           VALUES ($1, $2, 'etransfer', $3, 'requires_action', 5000, $4, now(), now())`,
          [`PAY-${key}`, o!.id, ref, key],
        );
      await attempt('NB-7K4Q', 'a1');
      await db.query(`UPDATE payment_attempts SET status = 'cancelled' WHERE provider_ref = 'NB-7K4Q'`);
      await expect(attempt('NB-7K4Q', 'a2')).rejects.toThrow(); // reference unique
      await expect(attempt('NB-0O1I', 'a3')).rejects.toThrow(); // ambiguous characters refused
      await db.query(`INSERT INTO wallet_instruments (customer_id, kind, label, source, status, order_id, created_at) VALUES ($1, 'deposit', 'Booking deposit', 'purchase', 'active', $2, now())`, [c!.id, o!.id]);
      // One instrument per deposit order.
      await expect(db.query(`INSERT INTO wallet_instruments (customer_id, kind, label, source, status, order_id, created_at) VALUES ($1, 'deposit', 'Booking deposit', 'purchase', 'active', $2, now())`, [c!.id, o!.id])).rejects.toThrow();
    } finally {
      await db.close();
      await rm(dir, { recursive: true, force: true });
    }
  });
});

describe('settings contract', () => {
  it('an older bootstrap or cache without prepay reads as prepay off', () => {
    const old: Record<string, unknown> = { ...PREPAY_SETTINGS };
    delete old.prepay;
    expect(settingsSchema.parse(old).prepay).toEqual(PREPAY_DEFAULTS);
    expect(PREPAY_DEFAULTS.enabled).toBe(false);
  });
});

const PREPAY_SETTINGS = {
  bookingMode: 'handoff',
  freeChangeHours: 48,
  lateCancelOutcome: 'credit',
  lateChangeOutcome: 'credit',
  noShowOutcome: 'keepDeposit',
  slotHoldMinutes: 10,
  slotHoldWarningMinutes: 2,
  paymentMethods: { card: true, applePay: true, googlePay: true, klarna: true, affirm: true },
  financingLine: { on: false, minCAD: 500 },
  gift: { presetsCAD: [50], customRangeCAD: [25, 500], expiry: null, designs: ['thanks'] },
  consultation: { priceCAD: 20, credited: true },
  secondApprover: { on: false, fields: [] },
  clinicHours: null,
  ratingLine: { on: false, source: 'Fresha' },
  giftRefundDays: 14,
  reminderSender: 'fresha',
  reminderHours: [48],
  quietHours: { start: '21:00', end: '08:00' },
  deletionGraceDays: 30,
  sample: true,
  prepay: PREPAY_DEFAULTS,
} as const;

describe('depositMethods: global switch ∧ deposit switch ∧ provider capability', () => {
  const ALL = ['card', 'apple_pay', 'google_pay', 'klarna', 'affirm'] as const;
  const dev: ProviderCaps = { methods: ALL, live: false };
  const live: ProviderCaps = { methods: ALL, live: true };
  const s = (over: { global?: Partial<Settings['paymentMethods']>; methods?: Partial<Settings['prepay']['methods']>; etransfer?: Partial<Settings['prepay']['etransfer']> } = {}) => ({
    paymentMethods: { ...PREPAY_SETTINGS.paymentMethods, ...over.global },
    prepay: { ...PREPAY_DEFAULTS, methods: { ...PREPAY_DEFAULTS.methods, ...over.methods }, etransfer: { ...PREPAY_DEFAULTS.etransfer, email: 'payments@nanobeauty.ca', ...over.etransfer } },
  });

  it('offers every switched-on method the provider takes, plus e-Transfer with an email', () => {
    expect(depositMethods(s(), live, 'production')).toEqual([...ALL, 'etransfer']);
  });

  it('dev-provider methods are offered only in local development/tests; e-Transfer still works in production', () => {
    expect(depositMethods(s(), dev, 'development')).toEqual([...ALL, 'etransfer']);
    expect(depositMethods(s(), dev, 'staging')).toEqual(['etransfer']);
    expect(depositMethods(s(), dev, 'production')).toEqual(['etransfer']);
  });

  it('a method off globally is off for deposits; the deposit switch narrows further; wallets covers both', () => {
    expect(depositMethods(s({ global: { klarna: false } }), live, 'production')).not.toContain('klarna');
    expect(depositMethods(s({ methods: { wallets: false } }), live, 'production')).toEqual(['card', 'klarna', 'affirm', 'etransfer']);
    expect(depositMethods(s({ methods: { card: false, affirm: false } }), live, 'production')).toEqual(['apple_pay', 'google_pay', 'klarna', 'etransfer']);
  });

  it('only what the provider can really take', () => {
    expect(depositMethods(s(), { methods: ['card'], live: true }, 'production')).toEqual(['card', 'etransfer']);
  });

  it('e-Transfer needs both its switch and an email', () => {
    expect(depositMethods(s({ etransfer: { enabled: false } }), live, 'production')).not.toContain('etransfer');
    expect(depositMethods(s({ etransfer: { email: null } }), live, 'production')).not.toContain('etransfer');
  });

  it('a real way to pay = a live provider or e-Transfer with an email', () => {
    const p = s().prepay;
    expect(hasRealPaymentMethod(p, { live: true })).toBe(true);
    expect(hasRealPaymentMethod(p, { live: false })).toBe(true);
    expect(hasRealPaymentMethod({ ...p, etransfer: { ...p.etransfer, email: null } }, { live: false })).toBe(false);
    expect(hasRealPaymentMethod({ ...p, etransfer: { ...p.etransfer, enabled: false } }, { live: false })).toBe(false);
  });
});
