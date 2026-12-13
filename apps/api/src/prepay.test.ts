import { PREPAY_DEFAULTS, settingsSchema, type Settings } from '@nano/contracts';
import { copyFile, mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { openDb, type Db } from './db';
import { migrate } from './migrate';
import { depositMethods, hasRealPaymentMethod, type ProviderCaps } from './prepay';

const MIGRATIONS = fileURLToPath(new URL('../migrations/', import.meta.url));
// A copy of the migrations folder with only the files before `prefix` (a database "at" an older migration).
async function upTo(prefix: string): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'nano-mig-'));
  for (const f of (await readdir(MIGRATIONS)).filter((f) => f.endsWith('.sql') && f < prefix)) await copyFile(join(MIGRATIONS, f), join(dir, f));
  return dir;
}
const settingsOf = async (db: Db) => (await db.query<{ settings: Settings; version: number }>('SELECT settings, version FROM app_settings WHERE id = 1'))[0]!;

describe('migration 0018_prepay', () => {
  it('applies on a fresh database with prepay off by default and the old deposit amount carried over', async () => {
    const dir = await upTo('0019');
    const db = await openDb(process.env.TEST_DATABASE_URL);
    try {
      expect(await migrate(db, dir)).toContain('0018_prepay.sql');
      const { settings } = await settingsOf(db);
      expect(settingsSchema.parse(settings).prepay).toEqual(PREPAY_DEFAULTS);
      // `deposit` stays in the row for one release so older apps still parse it.
      expect(settings.deposit).toEqual({ amountCAD: 50, overCAD: 150 });
    } finally {
      await db.close();
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('applies on a database at 0017, migrating deposit.amountCAD once and keeping existing rows valid', async () => {
    const dir = await upTo('0018');
    const db = await openDb(process.env.TEST_DATABASE_URL);
    try {
      await migrate(db, dir);
      await db.exec(`UPDATE app_settings SET settings = jsonb_set(settings, '{deposit}', '{"amountCAD": 75, "overCAD": 150}') WHERE id = 1;`);
      const before = await settingsOf(db);
      await copyFile(join(MIGRATIONS, '0018_prepay.sql'), join(dir, '0018_prepay.sql'));
      expect(await migrate(db, dir)).toEqual(['0018_prepay.sql']);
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

const CLINIC_POLICY =
  'We kindly ask that you cancel or reschedule at least 24 hours before your appointment. Cancellations made within less than 24 hours may be subject to a cancellation fee of $25. No-shows may be charged up to $25 of the scheduled service. Thank you for respecting our time and helping us keep our schedule running smoothly.';
const CLINIC_PREPAY = {
  enabled: false,
  amountCAD: 25,
  methods: { card: true, wallets: true, klarna: true, affirm: true },
  etransfer: { enabled: true, email: 'nanobeauty7@gmail.com', gate: 'none', expireDays: 1 },
  financingMinCAD: 500,
  remindUnbookedDays: 1,
};
const bookingPolicy = async (db: Db) =>
  (await db.query<{ sections: { heading: string; body: string }[]; sample: boolean; version_label: string }>("SELECT sections, sample, version_label FROM policies WHERE id = 'booking'"))[0]!;

describe('migration 0021_clinic_prepay_values (D-QA-54)', () => {
  it('fresh database: the clinic values, prepay still off, 24 h window, the clinic policy published without Sample', async () => {
    const db = await openDb(process.env.TEST_DATABASE_URL);
    try {
      expect(await migrate(db)).toContain('0021_clinic_prepay_values.sql');
      const { settings } = await settingsOf(db);
      expect(settingsSchema.parse(settings).prepay).toEqual(CLINIC_PREPAY);
      expect(settings.freeChangeHours).toBe(24);
      expect(await bookingPolicy(db)).toEqual({ sections: [{ heading: '', body: CLINIC_POLICY }], sample: false, version_label: 'v2' });
      expect((await db.query<{ n: number }>("SELECT COUNT(*)::int AS n FROM policy_versions WHERE policy_id = 'booking'"))[0]!.n).toBe(2);
    } finally {
      await db.close();
    }
  });

  it('database at 0020: applies once and bumps the settings version; running the file again changes nothing', async () => {
    const dir = await upTo('0021');
    const db = await openDb(process.env.TEST_DATABASE_URL);
    try {
      await migrate(db, dir);
      const before = await settingsOf(db);
      // Only 0021 is added to the folder, so later migrations (0022+) don't run in this check.
      await copyFile(join(MIGRATIONS, '0021_clinic_prepay_values.sql'), join(dir, '0021_clinic_prepay_values.sql'));
      expect(await migrate(db, dir)).toEqual(['0021_clinic_prepay_values.sql']);
      const after = await settingsOf(db);
      expect(after.settings.prepay).toEqual(CLINIC_PREPAY);
      expect(after.version).toBeGreaterThan(before.version);
      await db.exec(await readFile(join(MIGRATIONS, '0021_clinic_prepay_values.sql'), 'utf8'));
      expect(await settingsOf(db)).toEqual(after);
      expect((await bookingPolicy(db)).version_label).toBe('v2');
    } finally {
      await db.close();
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("never overwrites an Owner's edit: edited prepay values, saved Rules and a published policy stay", async () => {
    const dir = await upTo('0021');
    const db = await openDb(process.env.TEST_DATABASE_URL);
    try {
      await migrate(db, dir);
      await db.exec(`UPDATE app_settings SET settings = jsonb_set(jsonb_set(jsonb_set(jsonb_set(settings,
        '{prepay,amountCAD}', '40'), '{prepay,etransfer,email}', '"desk@example.com"'), '{prepay,etransfer,expireDays}', '5'),
        '{sample}', 'false') WHERE id = 1;`);
      await db.exec(`UPDATE policies SET sections = '[{"heading":"Changes","body":"Owner wording."}]', sample = false WHERE id = 'booking';`);
      await migrate(db);
      const { settings } = await settingsOf(db);
      expect(settings.prepay).toEqual({ ...CLINIC_PREPAY, amountCAD: 40, etransfer: { ...CLINIC_PREPAY.etransfer, email: 'desk@example.com', expireDays: 5 } });
      expect(settings.freeChangeHours).toBe(48); // Rules were saved (sample false): left alone
      expect((await bookingPolicy(db)).sections).toEqual([{ heading: 'Changes', body: 'Owner wording.' }]);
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
