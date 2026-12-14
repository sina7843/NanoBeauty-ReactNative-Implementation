import type { Channel, Settings } from '@nano/contracts';
import type { Db, Queryable } from '../db';
import type { Integrations } from '../integrations';
import { APP_LINK_BASE, atSendTime, DELIVERY, renderChannels, type ChannelCopy, type DeliverySpec } from './templates';

const iso = (ms: number) => new Date(ms).toISOString();
const HOUR = 3600_000;
const BATCH = 100;
const STALE_PUSH_MS = 12 * HOUR;

type Note = { id: string; audience: 'customer' | 'staff'; customer_id: string | null; permission: string | null; template: string; data: Record<string, unknown> };
type Recipient = { id: string; phone: string | null; email: string | null; deleted: boolean };
type Ctx = { settings: Settings; tz: string };

async function context(db: Queryable): Promise<Ctx> {
  const [s] = await db.query<{ settings: Settings; clinic: { timezone?: string } }>('SELECT settings, clinic FROM app_settings WHERE id = 1');
  return { settings: s!.settings, tz: s!.clinic.timezone ?? 'America/Vancouver' };
}

const minutesOf = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
function localMinutes(ms: number, tz: string) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(ms));
  return Number(parts.find((p) => p.type === 'hour')!.value) * 60 + Number(parts.find((p) => p.type === 'minute')!.value);
}

/** Quiet hours in clinic time (spec 3: 9 pm–8 am). Returns when they end, or null when it isn't quiet now. */
export function quietUntil(now: number, { settings, tz }: Ctx): number | null {
  const { start, end } = settings.quietHours;
  const m = localMinutes(now, tz);
  const s = minutesOf(start);
  const e = minutesOf(end);
  const quiet = s <= e ? m >= s && m < e : m >= s || m < e;
  if (!quiet) return null;
  // From the start of the current minute, so a run at 07:59:30 doesn't land just before the end.
  return now - (now % 60_000) + (((e - m + 1440) % 1440) || 1440) * 60_000;
}

const str = (d: Record<string, unknown>) => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v === null || v === undefined ? '' : String(v)]));

async function recipients(db: Queryable, n: Note): Promise<Recipient[]> {
  if (n.audience === 'customer') {
    const rows = await db.query<{ id: string; phone_e164: string; email: string | null; deleted_at: Date | null }>('SELECT id, phone_e164, email, deleted_at FROM customers WHERE id = $1', [n.customer_id]);
    return rows.map((c) => ({ id: c.id, phone: c.phone_e164, email: c.email, deleted: !!c.deleted_at }));
  }
  // Approval outcomes go to the person who submitted; other staff notices to everyone holding the permission (D34).
  const submitter = typeof n.data.submitter === 'string' ? n.data.submitter : null;
  const rows = submitter
    ? await db.query<{ id: string }>('SELECT DISTINCT customer_id AS id FROM staff_roles WHERE customer_id = $1', [submitter])
    : await db.query<{ id: string }>(
        'SELECT DISTINCT sr.customer_id AS id FROM staff_roles sr JOIN role_permissions rp ON rp.role = sr.role WHERE rp.permission = $1',
        [n.permission],
      );
  return rows.map((r) => ({ id: r.id, phone: null, email: null, deleted: false }));
}

/** Why a channel isn't used for this person, or null when it should go. */
async function skipReason(db: Queryable, spec: DeliverySpec, r: Recipient, ctx: Ctx): Promise<string | null> {
  if (r.deleted) return 'account_deleted';
  // NOTIF 07: one sender. If Fresha sends reminders the app never does, even for rows queued before the switch.
  if (spec.kind === 'reminder' && ctx.settings.reminderSender !== 'app') return 'fresha_sends_reminders';
  if (spec.kind === 'reminder' || spec.preference === 'reminders') {
    const [p] = await db.query<{ reminders: boolean }>('SELECT reminders FROM customer_preferences WHERE customer_id = $1', [r.id]);
    if (p && !p.reminders) return 'reminders_off';
  }
  return null;
}

/**
 * R5-NTF-3 (NTF-11/12 "Nano Beauty · Staff · now", "staff device only"): staff pushes carry a staff marker — Android
 * channel `staff` (named "Staff" on the phone), iOS subtitle "Staff" — for the push adapter to pass through, and go only
 * to phones registered from the staff workspace.
 */
export const STAFF_PUSH = { audience: 'staff', channelId: 'staff', subtitle: 'Staff' } as const;

async function send(integrations: Integrations, db: Queryable, channel: Channel, r: Recipient, template: string, msg: ChannelCopy, staff: boolean) {
  // Each channel gets its own board copy (N-ACC-1): push title/body, the text, or the email subject/body/button.
  const href = (channel === 'email' && msg.emailHref) || msg.href;
  const base = { href: href ?? '', link: href ? `${APP_LINK_BASE}${href}` : '', recipient: r.id };
  const data =
    channel === 'push'
      ? { ...base, title: msg.push.title, body: msg.push.body, ...(staff ? STAFF_PUSH : {}) }
      : channel === 'sms'
        ? { ...base, text: msg.sms, body: msg.sms }
        : { ...base, subject: msg.email.subject, title: msg.email.subject, body: msg.email.body, cta: msg.email.cta ?? '' };
  if (channel === 'push') {
    const devices = await db.query<{ token: string }>(`SELECT token FROM push_devices WHERE customer_id = $1${staff ? ' AND staff' : ''}`, [r.id]);
    if (!devices.length) return { status: 'skipped' as const, reason: staff ? 'no_staff_device' : 'no_device' };
    let sent = 0;
    for (const d of devices) {
      await integrations.messages.send({ channel: 'push', to: d.token, template, data }).then(
        () => sent++,
        () => undefined,
      );
    }
    return sent ? { status: 'sent' as const, reason: null } : { status: 'failed' as const, reason: 'provider_error' };
  }
  const to = channel === 'sms' ? r.phone : r.email;
  if (!to) return { status: 'skipped' as const, reason: channel === 'sms' ? 'no_phone' : 'no_email' };
  return integrations.messages.send({ channel, to, template, data }).then(
    () => ({ status: 'sent' as const, reason: null }),
    () => ({ status: 'failed' as const, reason: 'provider_error' }),
  );
}

/**
 * Delivers one outbox row to every recipient and channel, once each (unique delivery rows make a retry safe).
 * Texts and non-urgent pushes wait for quiet hours to end; email doesn't. Failed sends are recorded, never retried
 * as "sent" — the inbox copy is always there (NOTIF 05).
 */
async function deliverOne(db: Db, integrations: Integrations, n: Note, ctx: Ctx, now: number) {
  const spec = DELIVERY[n.template];
  // The notification id is the inbox message id, so a push opens that message (ACC-05), not the list (NG-WP-4).
  const data = { ...str(n.data), id: n.id };
  const msg = renderChannels(n.template, atSendTime(n.template, data, now));
  // A reminder for a visit that has already started is dropped, never sent late (R4-ACC-1).
  const stale = n.template === 'NTF-02.reminder' && typeof n.data.startsAt === 'string' && Date.parse(n.data.startsAt) <= now;
  if (!spec || !msg || stale) {
    await db.query('UPDATE notifications SET delivered_at = $2 WHERE id = $1', [n.id, iso(now)]);
    return;
  }
  const quiet = spec.urgent ? null : quietUntil(now, ctx);
  let waitUntil: number | null = null;
  for (const r of await recipients(db, n)) {
    const done = new Set((await db.query<{ channel: string }>('SELECT channel FROM notification_deliveries WHERE notification_id = $1 AND recipient_id = $2', [n.id, r.id])).map((x) => x.channel));
    const skip = await skipReason(db, spec, r, ctx);
    for (const channel of spec.channels) {
      if (done.has(channel)) continue;
      if (!skip && quiet && channel !== 'email') {
        waitUntil = quiet;
        continue;
      }
      // Claim first: whoever inserts the row sends; a parallel run (or a second instance) finds it and moves on.
      const [claim] = await db.query<{ id: string }>(
        `INSERT INTO notification_deliveries (notification_id, recipient_id, channel, status, reason, created_at) VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (notification_id, recipient_id, channel) DO NOTHING RETURNING id`,
        [n.id, r.id, channel, skip ? 'skipped' : 'pending', skip, iso(now)],
      );
      if (!claim || skip) continue;
      const result = await send(integrations, db, channel, r, n.template, msg, n.audience === 'staff');
      await db.query('UPDATE notification_deliveries SET status = $2, reason = $3 WHERE id = $1', [claim.id, result.status, result.reason]);
    }
  }
  if (waitUntil) await db.query('UPDATE notifications SET next_attempt_at = $2 WHERE id = $1', [n.id, iso(waitUntil)]);
  else await db.query('UPDATE notifications SET delivered_at = $2, next_attempt_at = NULL WHERE id = $1', [n.id, iso(now)]);
}

/** Outbox rows that are due. One failing row is reported and the rest still go. */
export async function dispatchDue(db: Db, integrations: Integrations, now: number, onError?: (id: string, err: unknown) => void): Promise<number> {
  const ctx = await context(db);
  const due = await db.query<Note>(
    `SELECT id::text AS id, audience, customer_id, permission, template, data FROM notifications
      WHERE delivered_at IS NULL AND (next_attempt_at IS NULL OR next_attempt_at <= $1) ORDER BY id LIMIT ${BATCH}`,
    [iso(now)],
  );
  for (const n of due) {
    try {
      await deliverOne(db, integrations, n, ctx, now);
    } catch (err) {
      onError?.(n.id, err);
    }
  }
  return due.length;
}

/**
 * NTF-02 (NOTIF 02, 07). Only when the app is the reminder sender. Each visit gets the reminder for the nearest
 * configured timing it has reached; the dedupe key makes a repeated run (or two servers) queue it once.
 */
export async function queueReminders(db: Db, now: number): Promise<number> {
  const ctx = await context(db);
  if (ctx.settings.reminderSender !== 'app') return 0;
  const hours = [...ctx.settings.reminderHours].sort((a, b) => a - b);
  const visits = await db.query<{ id: string; customer_id: string; starts_at: Date; service_name: string }>(
    `SELECT v.id, v.customer_id, v.starts_at, v.service_name FROM visits v JOIN customers c ON c.id = v.customer_id
       LEFT JOIN customer_preferences p ON p.customer_id = v.customer_id
      WHERE v.status IN ('confirmed', 'pending', 'changed') AND v.starts_at > $1 AND v.starts_at <= $2 AND c.deleted_at IS NULL AND COALESCE(p.reminders, true)`,
    [iso(now), iso(now + hours[hours.length - 1]! * HOUR)],
  );
  let queued = 0;
  for (const v of visits) {
    const h = hours.find((x) => v.starts_at.getTime() - now <= x * HOUR)!;
    // NTF-02: absolute times only; "tomorrow at 2:30 pm" and "free changes end today" are worked out when it's sent.
    const freeEnd = v.starts_at.getTime() - ctx.settings.freeChangeHours * HOUR;
    const data = { visitId: v.id, service: v.service_name, startsAt: v.starts_at.toISOString(), freeEndsAt: freeEnd > now ? new Date(freeEnd).toISOString() : '', tz: ctx.tz };
    const rows = await db.query(
      `INSERT INTO notifications (audience, customer_id, template, data, created_at, dedupe_key) VALUES ('customer', $1, 'NTF-02.reminder', $2, $3, $4)
       ON CONFLICT (dedupe_key) DO NOTHING RETURNING id`,
      [v.customer_id, JSON.stringify(data), iso(now), `reminder:${v.id}:${h}:${v.starts_at.toISOString()}`],
    );
    queued += rows.length;
  }
  return queued;
}

/** STF-35 audience phones now: latest marketing consent yes, not deleted, the "past clients" filter; optionally only `tokens`. */
async function offerDevices(db: Queryable, category: string | null, tokens: string[] | null) {
  // N-SEL-14 "Past facial clients": only people with a completed visit for a treatment in that category.
  return db.query<{ token: string }>(
    `SELECT d.token FROM push_devices d JOIN customers c ON c.id = d.customer_id
      WHERE c.deleted_at IS NULL AND (SELECT granted FROM consents k WHERE k.customer_id = d.customer_id AND k.purpose = 'marketing' ORDER BY recorded_at DESC, id DESC LIMIT 1)
        AND ($1::text IS NULL OR EXISTS (SELECT 1 FROM visits v JOIN services s ON s.id = v.service_id WHERE v.customer_id = d.customer_id AND v.status = 'completed' AND s.category_id = $1))
        AND ($2::text[] IS NULL OR d.token = ANY($2::text[]))`,
    [category, tokens],
  );
}

/** Sends one offer to these phones; returns how many the push service took and the tokens that failed. */
async function sendOffer(integrations: Integrations, m: { text: string; opens: string }, devices: { token: string }[]) {
  let sent = 0;
  const failed: string[] = [];
  for (const d of devices) {
    await integrations.messages.send({ channel: 'push', to: d.token, template: 'STF-35.offer', data: { title: 'Nano Beauty', body: m.text, href: m.opens, link: `${APP_LINK_BASE}${m.opens}` } }).then(
      () => sent++,
      () => void failed.push(d.token),
    );
  }
  return { sent, failed };
}

/**
 * STF-35 marketing pushes at their time. The audience is re-checked now (latest marketing consent, not deleted);
 * quiet hours hold them back. Claimed before sending, so a message goes out at most once per phone. Phones whose send
 * failed are tried again on later runs until 12 hours after the send time (re-checked against the audience), then
 * dropped — STF-35 sent says how many are still being tried.
 */
export async function deliverPushMessages(db: Db, integrations: Integrations, now: number): Promise<number> {
  // An offer push that couldn't go out within 12 hours of its time (outage, quiet hours) is dropped, not sent late;
  // so are phones still being retried. Done before the quiet-hours check, so STF-35 never says "will get it later" overnight
  // about a phone that won't.
  await db.query(`UPDATE push_messages SET status = 'cancelled', sent_count = 0, version = version + 1 WHERE status = 'scheduled' AND send_at <= $1`, [iso(now - STALE_PUSH_MS)]);
  await db.query(`UPDATE push_messages SET retry_tokens = '{}' WHERE status = 'sent' AND cardinality(retry_tokens) > 0 AND send_at <= $1`, [iso(now - STALE_PUSH_MS)]);
  const ctx = await context(db);
  if (quietUntil(now, ctx)) return 0;
  const retries = await db.query<{ id: string; text: string; opens: string; audience_category: string | null; retry_tokens: string[] }>(
    `SELECT id, text, opens, audience_category, retry_tokens FROM push_messages WHERE status = 'sent' AND cardinality(retry_tokens) > 0`,
  );
  for (const m of retries) {
    // Claim this batch of tokens; a parallel run finds them gone.
    const [claimed] = await db.query(`UPDATE push_messages SET retry_tokens = '{}' WHERE id = $1 AND retry_tokens = $2::text[] RETURNING id`, [m.id, m.retry_tokens]);
    if (!claimed) continue;
    const { sent, failed } = await sendOffer(integrations, m, await offerDevices(db, m.audience_category, m.retry_tokens));
    await db.query('UPDATE push_messages SET sent_count = COALESCE(sent_count, 0) + $2, retry_tokens = retry_tokens || $3::text[] WHERE id = $1', [m.id, sent, failed]);
  }
  const due = await db.query<{ id: string; text: string; opens: string; audience_category: string | null }>(`SELECT id, text, opens, audience_category FROM push_messages WHERE status = 'scheduled' AND send_at <= $1`, [iso(now)]);
  for (const m of due) {
    const [claimed] = await db.query(`UPDATE push_messages SET status = 'sent', sent_at = $2, version = version + 1 WHERE id = $1 AND status = 'scheduled' RETURNING id`, [m.id, iso(now)]);
    if (!claimed) continue;
    const { sent, failed } = await sendOffer(integrations, m, await offerDevices(db, m.audience_category, null));
    await db.query('UPDATE push_messages SET sent_count = $2, retry_tokens = $3::text[] WHERE id = $1', [m.id, sent, failed]);
  }
  return due.length;
}
