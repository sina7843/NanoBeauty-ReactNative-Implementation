import { randomBytes } from 'node:crypto';
import {
  handoffRequestSchema,
  visitRequestCreateSchema,
  visitRequestTransitionSchema,
  type BookingMode,
  type HandoffStatus,
  type Visit,
  type VisitRequest,
  type VisitsResponse,
} from '@nano/contracts';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { assertOnboarded, authenticate, type AuthContext } from '../auth/session';
import { formatWhen, knownAs, visitWhen } from '../notifications/templates';
import type { Queryable } from '../db';
import { toAreas } from '../content/routes';
import { HttpError } from '../errors';
import { effectiveBookingMode } from '../bookingGate';
import type { FreshaVisit } from '../integrations';
import { closedGate } from '../wallet/prepay';

const iso = (ms: number) => new Date(ms).toISOString();
/** A hand-off link stays checkable for a day (relaunch, slow sync); after that the return check is just "not yet". */
const HANDOFF_TTL_MS = 24 * 3600_000;
/** How long the return check says "checking", from the first check after Fresha closes, before "not yet". */
const CHECKING_WINDOW_MS = 90_000;
/** Fresha is read at most this often per customer; the 3 s return-check polls answer from the last read. */
const SYNC_MIN_INTERVAL_MS = 15_000;
const OPEN_STATUSES = ['submitted', 'in_progress', 'call_needed'];

/** A move/cancel notice already sent for a visit within this window is not repeated by the next sync (N-ACC-7). */
const ONE_NOTICE_MS = 24 * 3600_000;

/** Staff transitions (STF-24). Declined and done are final. In hand-off mode done straight from an open status is how a change is made (D-QA-34). */
const TRANSITIONS: Record<string, readonly string[]> = {
  submitted: ['in_progress', 'approved', 'declined', 'call_needed', 'done'],
  in_progress: ['approved', 'declined', 'call_needed', 'done'],
  call_needed: ['in_progress', 'approved', 'declined', 'done'],
  approved: ['done'],
  declined: [],
  done: [],
};
/**
 * Customer is told about these outcomes (BOOK 18); NTF-03 covers an approved change (in hand-off mode only once it is
 * done, see the transition route). "Call" (call_needed) is the clinic's own to-do: it changes the queue, not what the
 * customer is told (ST-6).
 */
const CUSTOMER_TEMPLATE: Record<string, string> = {
  approved: 'NTF-03.visit_request_approved',
  cancelled: 'visit_request_cancel_done',
  declined: 'visit_request_declined',
};
/** The Fresha read-back notice that tells the same thing (one notice per change, N-ACC-7). */
const SAME_AS_SYNC: Record<string, string> = { approved: 'NTF-03.visit_changed', cancelled: 'NTF-04.visit_cancelled' };

/**
 * What the customer is told for a staff transition (D-QA-34). Hand-off mode: staff move or cancel the visit in Fresha,
 * then mark the request done, from any open status or after approving. "Close without a message" (silent) tells
 * nothing. In-app mode approval is the change.
 */
function outcomeOf(handoff: boolean, to: string, type: VisitRequest['type'], silent: boolean): string | null {
  if (to === 'declined') return 'declined';
  if (to !== 'done' && to !== 'approved') return null;
  const made = type === 'cancel' ? 'cancelled' : 'approved';
  if (handoff) return to === 'done' && !silent ? made : null;
  return to === 'approved' ? made : null;
}

type VisitRow = {
  id: string;
  external_ref: string;
  source: 'fresha_sync' | 'inapp';
  service_id: string | null;
  service_name: string;
  detail: string | null;
  professional_name: string | null;
  starts_at: Date;
  duration_min: number | null;
  status: Visit['status'];
  deposit_cad: string | null;
  first_seen_at: Date;
};
type RequestRow = {
  id: string;
  reference: string;
  visit_id: string;
  customer_id: string;
  type: VisitRequest['type'];
  status: VisitRequest['status'];
  message: string;
  decline_reason: string | null;
  created_at: Date;
};

const toRequest = (r: RequestRow): VisitRequest => ({
  id: r.id,
  reference: r.reference,
  visitId: r.visit_id,
  type: r.type,
  status: r.status,
  message: r.message,
  declineReason: r.decline_reason,
  createdAt: r.created_at.toISOString(),
});

const toVisit = (v: VisitRow, open: RequestRow | undefined): Visit => ({
  id: v.id,
  ref: v.external_ref,
  source: v.source,
  serviceId: v.service_id,
  serviceName: v.service_name,
  detail: v.detail,
  professional: v.professional_name,
  startsAt: v.starts_at.toISOString(),
  durationMin: v.duration_min,
  status: v.status,
  depositCAD: v.deposit_cad === null ? null : Number(v.deposit_cad),
  openRequest: open ? toRequest(open) : null,
});

export async function clinicTz(db: Queryable): Promise<string> {
  const [s] = await db.query<{ clinic: { timezone?: string } }>('SELECT clinic FROM app_settings WHERE id = 1');
  return s?.clinic.timezone ?? 'America/Vancouver';
}

/** Notification hook (spec 3): written to the outbox in the same transaction; NANO-09 delivers. */
export async function notify(
  db: Queryable,
  n: { audience: 'customer' | 'staff'; customerId?: string; permission?: string; template: string; data: Record<string, unknown>; now: number },
) {
  await db.query('INSERT INTO notifications (audience, customer_id, permission, template, data, created_at) VALUES ($1, $2, $3, $4, $5, $6)', [
    n.audience,
    n.customerId ?? null,
    n.permission ?? null,
    n.template,
    JSON.stringify(n.data),
    iso(n.now),
  ]);
}

export function registerVisitRoutes(app: FastifyInstance, { now }: { now: () => number }) {
  const { db, integrations } = app;
  const auth = (authorization: string | undefined) => authenticate(db, authorization, now());

  // ponytail: per-process throttle; move to a `customers.fresha_synced_at` column when the API runs as several instances.
  const lastSync = new Map<string, number>();

  /**
   * Pull the customer's bookings from Fresha when a read-back exists (BOOK 19). Returns whether the visits table
   * reflects Fresha (now or within the last few seconds). A Fresha failure degrades to "not synced", never a 500.
   */
  async function sync(customerId: string, { force = false } = {}): Promise<boolean> {
    if (!integrations.fresha.isConnected()) return false;
    const last = lastSync.get(customerId);
    if (!force && last !== undefined && now() - last < SYNC_MIN_INTERVAL_MS) return true;
    const [c] = await db.query<{ phone_e164: string }>('SELECT phone_e164 FROM customers WHERE id = $1', [customerId]);
    let read: Awaited<ReturnType<typeof integrations.fresha.readVisits>>;
    try {
      read = await integrations.fresha.readVisits(c!.phone_e164);
    } catch (err) {
      app.log.warn({ err }, 'Fresha read-back failed');
      return false;
    }
    if (read.status !== 'synced') return false;
    const visits = read.visits;
    const t = iso(now());
    await db.transaction(async (tx) => {
      for (const v of visits) await upsert(tx, customerId, v, t);
    });
    lastSync.set(customerId, now());
    return true;
  }

  /**
   * NTF-01/03/04 from the read-back: a new upcoming booking, a moved one, a cancelled one. Each event is queued once
   * (dedupe key); bookings already in the past when first seen don't notify.
   */
  async function upsert(tx: Queryable, customerId: string, v: FreshaVisit, t: string) {
    const [before] = await tx.query<{ id: string; starts_at: Date; status: string }>('SELECT id, starts_at, status FROM visits WHERE customer_id = $1 AND external_ref = $2', [
      customerId,
      v.ref,
    ]);
    {
      await tx.query(
        `INSERT INTO visits (customer_id, external_ref, source, service_id, service_name, detail, professional_name, starts_at, duration_min, status, deposit_cad, synced_at, first_seen_at)
         VALUES ($1, $2, 'fresha_sync', (SELECT id FROM services WHERE id = $3), $4, $5, $6, $7, $8, $9, $10, $11, $11)
         ON CONFLICT (customer_id, external_ref) DO UPDATE SET
           service_name = EXCLUDED.service_name, detail = EXCLUDED.detail, professional_name = EXCLUDED.professional_name,
           starts_at = EXCLUDED.starts_at, duration_min = EXCLUDED.duration_min, status = EXCLUDED.status,
           deposit_cad = EXCLUDED.deposit_cad, synced_at = EXCLUDED.synced_at`,
        [customerId, v.ref, v.serviceId, v.serviceName, v.detail, v.professional, v.startsAt, v.durationMin, v.status, v.depositCAD, t],
      );
    }
    const [after] = await tx.query<{ id: string; starts_at: Date }>('SELECT id, starts_at FROM visits WHERE customer_id = $1 AND external_ref = $2', [customerId, v.ref]);
    const startsAt = after!.starts_at.getTime();
    if (startsAt <= now()) return;
    const deposit = v.depositCAD && v.depositCAD > 0 ? v.depositCAD : 0;
    // NTF-01/03/04 board copy: "Thu 16 Oct at 2:30 pm with Naz", deposit carried over (N-ACC-6, NG-WP-6).
    const data = {
      visitId: after!.id,
      service: v.serviceName,
      ...visitWhen(after!.starts_at, await clinicTz(tx)),
      professional: knownAs(v.professional),
      deposit: deposit ? '1' : '',
      depositAmount: deposit ? `$${Number.isInteger(deposit) ? deposit : deposit.toFixed(2)}` : '',
    };
    const queue = (template: string, key: string) =>
      tx.query(
        `INSERT INTO notifications (audience, customer_id, template, data, created_at, dedupe_key) VALUES ('customer', $1, $2, $3, $4, $5) ON CONFLICT (dedupe_key) DO NOTHING`,
        [customerId, template, JSON.stringify(data), t, key],
      );
    // The customer already heard it from the request being marked done (N-ACC-7).
    // ponytail: a time window, not a link to the request; a second real move within it would go untold by push.
    const toldByRequest = async (template: string) =>
      (await tx.query(`SELECT 1 FROM notifications WHERE customer_id = $1 AND template = $2 AND data->>'visitId' = $3 AND created_at > $4 LIMIT 1`, [customerId, template, after!.id, iso(now() - ONE_NOTICE_MS)])).length > 0;
    if (!before && (v.status === 'confirmed' || v.status === 'pending')) await queue('NTF-01.booking_confirmed', `confirmed:${after!.id}`);
    else if (before && v.status === 'cancelled' && before.status !== 'cancelled') {
      if (!(await toldByRequest('visit_request_cancel_done'))) await queue('NTF-04.visit_cancelled', `cancelled:${after!.id}`);
    } else if (before && before.starts_at.getTime() !== startsAt && v.status !== 'cancelled') {
      if (!(await toldByRequest('NTF-03.visit_request_approved'))) await queue('NTF-03.visit_changed', `changed:${after!.id}:${after!.starts_at.toISOString()}`);
    }
  }

  async function visitsFor(customerId: string): Promise<Visit[]> {
    const rows = await db.query<VisitRow>('SELECT * FROM visits WHERE customer_id = $1 ORDER BY starts_at', [customerId]);
    const open = await db.query<RequestRow>(`SELECT * FROM visit_requests WHERE customer_id = $1 AND status = ANY($2)`, [customerId, OPEN_STATUSES]);
    return rows.map((v) => toVisit(v, open.find((r) => r.visit_id === v.id)));
  }

  // VIS-01. Degrades to "not connected" (bookings live in Fresha) when there's no read-back.
  app.get('/v1/visits', async (request): Promise<VisitsResponse> => {
    const ctx = await auth(request.headers.authorization);
    const synced = await sync(ctx.customerId);
    const t = now();
    const all = await visitsFor(ctx.customerId);
    const isUpcoming = (v: Visit) => Date.parse(v.startsAt) >= t && ['confirmed', 'pending', 'changed'].includes(v.status);
    return {
      sync: synced ? 'synced' : 'not_connected',
      syncedAt: synced ? iso(t) : null,
      upcoming: all.filter(isUpcoming),
      past: all.filter((v) => !isUpcoming(v)).reverse(),
      freshaUrl: integrations.fresha.handoffUrl(),
      serverTime: iso(t),
    };
  });

  app.get('/v1/visits/:id', async (request) => {
    const ctx = await auth(request.headers.authorization);
    const { id } = z.object({ id: z.uuid() }).parse(request.params);
    const visit = (await visitsFor(ctx.customerId)).find((v) => v.id === id);
    if (!visit) throw new HttpError(404, 'not_found', 'Visit not found.');
    return visit;
  });

  // BKG-08. Records the intent only; the booking itself happens in Fresha. Idempotent per key.
  app.post('/v1/bookings/handoffs', { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } }, async (request) => {
    const ctx = await auth(request.headers.authorization);
    await assertOnboarded(db, ctx.customerId);
    const body = handoffRequestSchema.parse(request.body);
    const [settings] = await db.query<{ settings: { bookingMode: BookingMode } }>('SELECT settings FROM app_settings WHERE id = 1');
    if (!settings || effectiveBookingMode(settings.settings.bookingMode, integrations) !== 'handoff') throw new HttpError(409, 'conflict', 'Booking hand-off is not in use.');
    // NANO-16 (D-QA-44): no Fresha link until the deposit is paid. A UX gate only: the link itself is public.
    const prepay = await closedGate(db, integrations, ctx.customerId);
    if (prepay) throw new HttpError(409, 'PREPAY_REQUIRED', 'Pay the deposit first.', { prepay });
    const ids = [...new Set(body.items.map((i) => i.serviceId))];
    const live = await db.query<{ id: string; areas: unknown; book_via: string }>(`SELECT id, areas, book_via FROM services WHERE id = ANY($1) AND status = 'live'`, [ids]);
    if (live.length !== ids.length) throw new HttpError(409, 'conflict', 'A treatment in the basket is not bookable right now.');
    // D-QA-71: free services are arranged by phone or text and are never part of a visit.
    if (live.some((s) => s.book_via === 'contact')) throw new HttpError(400, 'bad_request', 'Call or text the clinic to arrange this one. It can’t be part of a visit.');
    // Areas must be ones the catalogue offers, within the per-visit maximum.
    for (const item of body.items) {
      const areas = toAreas(live.find((s) => s.id === item.serviceId)?.areas);
      if (!item.areas) continue;
      const offered = areas?.[item.areas.set].map((a) => a.name) ?? [];
      if (item.areas.names.length > (areas?.maxAreasPerVisit ?? 0) || item.areas.names.some((n) => !offered.includes(n)))
        throw new HttpError(400, 'validation_failed', 'Those areas are not offered for this treatment.');
    }
    // Record everything already booked in Fresha first, so the return check only counts bookings made after this.
    await sync(ctx.customerId, { force: true });
    const t = now();
    await db.query(
      `INSERT INTO booking_handoffs (customer_id, items, idempotency_key, created_at, expires_at)
       VALUES ($1, $2, $3, $4, $5) ON CONFLICT (customer_id, idempotency_key) DO NOTHING`,
      [ctx.customerId, JSON.stringify(body.items), body.idempotencyKey, iso(t), iso(t + HANDOFF_TTL_MS)],
    );
    const [h] = await db.query<{ id: string; expires_at: Date }>(
      'SELECT id, expires_at FROM booking_handoffs WHERE customer_id = $1 AND idempotency_key = $2',
      [ctx.customerId, body.idempotencyKey],
    );
    // ponytail: no prefill parameters — what Fresha accepts is unconfirmed (E2); the link opens the clinic page.
    return { id: h!.id, url: integrations.fresha.handoffUrl(), expiresAt: h!.expires_at.toISOString() };
  });

  // BKG-09. Truth from Fresha only: a browser coming back proves nothing (BOOK 16).
  app.get('/v1/bookings/handoffs/:id', async (request): Promise<HandoffStatus> => {
    const ctx = await auth(request.headers.authorization);
    const { id } = z.object({ id: z.uuid() }).parse(request.params);
    const t = now();
    // The "checking" window starts at the first check (the person is back from Fresha), not when Fresha opened.
    const [h] = await db.query<{
      id: string;
      created_at: Date;
      expires_at: Date;
      first_checked_at: Date;
      matched_visit_id: string | null;
      items: { serviceId: string }[];
    }>(
      `UPDATE booking_handoffs SET first_checked_at = COALESCE(first_checked_at, $3) WHERE id = $1 AND customer_id = $2
       RETURNING id, created_at, expires_at, first_checked_at, matched_visit_id, items`,
      [id, ctx.customerId, iso(t)],
    );
    if (!h) throw new HttpError(404, 'not_found', 'Booking hand-off not found.');
    const result = (state: HandoffStatus['state'], visit: Visit | null = null): HandoffStatus => ({ state, visit, checkAgainAt: null });

    if (h.matched_visit_id) {
      await sync(ctx.customerId);
      return result('confirmed', (await visitsFor(ctx.customerId)).find((v) => v.id === h.matched_visit_id) ?? null);
    }
    if (t > h.expires_at.getTime()) return result('notyet'); // an old link never matches a later booking
    if (!(await sync(ctx.customerId))) return result('notyet'); // can't read Fresha: never guess

    // A new Fresha booking no other hand-off has claimed; one for a treatment in this basket first.
    const rows = await db.query<{ id: string }>(
      `SELECT v.id FROM visits v WHERE v.customer_id = $1 AND v.source = 'fresha_sync' AND v.first_seen_at > $2
         AND v.status IN ('confirmed', 'pending') AND v.starts_at > $3
         AND NOT EXISTS (SELECT 1 FROM booking_handoffs b WHERE b.matched_visit_id = v.id)
       ORDER BY COALESCE(v.service_id = ANY($4), false) DESC, v.first_seen_at LIMIT 1`,
      [ctx.customerId, h.created_at.toISOString(), iso(t), h.items.map((i) => i.serviceId)],
    );
    const found = rows[0];
    if (found) {
      const claimed = await db.query('UPDATE booking_handoffs SET matched_visit_id = $2 WHERE id = $1 AND matched_visit_id IS NULL RETURNING id', [h.id, found.id]);
      if (claimed.length) return result('confirmed', (await visitsFor(ctx.customerId)).find((v) => v.id === found.id) ?? null);
    }
    return result(t - h.first_checked_at.getTime() < CHECKING_WINDOW_MS ? 'checking' : 'notyet');
  });

  // VIS-06 → clinic queue (BOOK 18). One open request per visit; retries return the same request.
  app.post('/v1/visits/:id/requests', { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } }, async (request) => {
    const ctx = await auth(request.headers.authorization);
    await assertOnboarded(db, ctx.customerId);
    const { id } = z.object({ id: z.uuid() }).parse(request.params);
    const body = visitRequestCreateSchema.parse(request.body);
    const t = now();
    return db.transaction(async (tx) => {
      const [visit] = await tx.query<VisitRow>('SELECT * FROM visits WHERE id = $1 AND customer_id = $2 FOR UPDATE', [id, ctx.customerId]);
      if (!visit) throw new HttpError(404, 'not_found', 'Visit not found.');
      const [same] = await tx.query<RequestRow>('SELECT * FROM visit_requests WHERE customer_id = $1 AND idempotency_key = $2', [
        ctx.customerId,
        body.idempotencyKey,
      ]);
      if (same) return toRequest(same);
      if (visit.starts_at.getTime() <= t || !['confirmed', 'pending', 'changed'].includes(visit.status)) {
        throw new HttpError(409, 'conflict', 'This visit can no longer be changed in the app.');
      }
      const [open] = await tx.query<RequestRow>(`SELECT * FROM visit_requests WHERE visit_id = $1 AND status = ANY($2)`, [visit.id, OPEN_STATUSES]);
      if (open) {
        // Same intent again (new key after a lost response): the open request. A different one would be lost: say so.
        if (open.type === body.type) return toRequest(open);
        throw new HttpError(409, 'conflict', 'A request for this visit is already with the clinic.');
      }
      const reference = `NB-R${randomBytes(3).toString('hex').toUpperCase()}`;
      const [row] = await tx.query<RequestRow>(
        `INSERT INTO visit_requests (reference, visit_id, customer_id, type, message, status, idempotency_key, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, 'submitted', $6, $7, $7) RETURNING *`,
        [reference, visit.id, ctx.customerId, body.type, body.message, body.idempotencyKey, iso(t)],
      );
      // NTF-11 to staff who can handle requests ("Jenna T. wants to move Thu 16 Oct, 2:30 pm"); acknowledgement to the customer.
      const [c] = await tx.query<{ first_name: string | null; last_name: string | null }>('SELECT first_name, last_name FROM customers WHERE id = $1', [ctx.customerId]);
      const who = [c?.first_name, c?.last_name ? `${c.last_name[0]}.` : null].filter(Boolean).join(' ');
      const what = body.type === 'cancel' ? 'cancel' : 'move';
      // NTF-11 "Inside 48 hours." when the visit is within the free-change window (late change or cancel).
      const [s] = await tx.query<{ settings: { freeChangeHours?: number } }>('SELECT settings FROM app_settings WHERE id = 1');
      const hours = s?.settings.freeChangeHours ?? 0;
      const late = hours > 0 && visit.starts_at.getTime() - t < hours * 3600_000 ? String(hours) : '';
      await notify(tx, { audience: 'staff', permission: 'requests.manage', template: 'NTF-11.request_needs_you', data: { requestId: row!.id, reference, who, what, when: formatWhen(visit.starts_at, await clinicTz(tx)), late }, now: t });
      await notify(tx, { audience: 'customer', customerId: ctx.customerId, template: 'visit_request_submitted', data: { requestId: row!.id, reference, visitId: visit.id }, now: t });
      return toRequest(row!);
    });
  });

  const staff = async (authorization: string | undefined): Promise<AuthContext> => {
    const ctx = await auth(authorization);
    if (!ctx.permissions.includes('requests.manage')) {
      throw new HttpError(403, 'forbidden', 'Your role can’t do this.', { missingPermission: 'requests.manage' });
    }
    return ctx;
  };

  // STF-23 queue data (UI in NANO-08).
  app.get('/v1/staff/requests', async (request) => {
    await staff(request.headers.authorization);
    // Approved requests stay listed until staff mark them done (hand-off: after moving the booking in Fresha).
    const rows = await db.query<RequestRow>(`SELECT * FROM visit_requests WHERE status = ANY($1) ORDER BY created_at`, [[...OPEN_STATUSES, 'approved']]);
    return rows.map(toRequest);
  });

  // STF-24. Audited; the customer is told the outcome. In hand-off mode staff move the booking in Fresha first.
  app.post('/v1/staff/requests/:id/transition', async (request) => {
    const ctx = await staff(request.headers.authorization);
    const { id } = z.object({ id: z.uuid() }).parse(request.params);
    const body = visitRequestTransitionSchema.parse(request.body);
    // Mark as done means it was changed in Fresha: read Fresha first. If it already shows the change, that read-back
    // tells the customer (NTF-03/NTF-04) and the request adds nothing (one notice, N-ACC-7 / D-QA-34).
    const [pending] = await db.query<RequestRow>('SELECT * FROM visit_requests WHERE id = $1', [id]);
    const readBack = pending && body.to === 'done' && !body.silent && pending.customer_id !== ctx.customerId ? await sync(pending.customer_id, { force: true }) : false;
    const t = now();
    return db.transaction(async (tx) => {
      const [r] = await tx.query<RequestRow>('SELECT * FROM visit_requests WHERE id = $1 FOR UPDATE', [id]);
      if (!r) throw new HttpError(404, 'not_found', 'Request not found.');
      if (r.customer_id === ctx.customerId) throw new HttpError(403, 'forbidden', 'Another staff member must handle your own request.');
      if (!TRANSITIONS[r.status]!.includes(body.to)) throw new HttpError(409, 'conflict', `A ${r.status} request can't become ${body.to}.`);
      const [updated] = await tx.query<RequestRow>(
        `UPDATE visit_requests SET status = $2, decline_reason = COALESCE($3, decline_reason), staff_note = COALESCE($4, staff_note),
           updated_at = $5, resolved_by = $6, closed_silently = $7 WHERE id = $1 RETURNING *`,
        [id, body.to, body.to === 'declined' ? body.reason : null, body.note ?? null, iso(t), ctx.customerId, body.to === 'done' && !!body.silent],
      );
      await tx.query(
        `INSERT INTO audit_entries (actor_id, actor_roles, item, field, old_value, new_value, reason, device, at)
         VALUES ($1, $2, $3, 'status', $4, $5, $6, $7, $8)`,
        [ctx.customerId, ctx.roles.join(','), `visit_request:${id}`, r.status, body.to, body.silent ? 'closed without a message' : (body.reason ?? body.note ?? null), String(request.headers['user-agent'] ?? ''), iso(t)],
      );
      // ST-6: in hand-off mode "approved" only means the clinic agreed; nothing has moved in Fresha yet. Staff move it
      // there and then mark the request done: that is when the customer hears it, never before.
      const [s] = await tx.query<{ settings: { bookingMode: BookingMode } }>('SELECT settings FROM app_settings WHERE id = 1');
      const handoff = !s || effectiveBookingMode(s.settings.bookingMode, integrations) === 'handoff';
      const outcome = outcomeOf(handoff, body.to, r.type, !!body.silent);
      const template = outcome && CUSTOMER_TEMPLATE[outcome];
      const same = outcome && SAME_AS_SYNC[outcome];
      const synced = same
        ? (await tx.query(`SELECT 1 FROM notifications WHERE customer_id = $1 AND template = $2 AND data->>'visitId' = $3 AND created_at >= $4 LIMIT 1`, [r.customer_id, same, r.visit_id, r.created_at.toISOString()])).length > 0
        : false;
      // Hand-off: Fresha read back fine but doesn't show the change yet. The next sync that sees it tells the customer
      // (upsert queues NTF-03.visit_changed / NTF-04.visit_cancelled), so nothing is queued now.
      const waitForFresha = handoff && body.to === 'done' && !!same && !synced && readBack === true;
      const customerNotice = !outcome ? 'none' : synced ? 'sent' : waitForFresha ? 'after_fresha' : 'sent';
      if (template && !synced && !waitForFresha) {
        const [v] = await tx.query<{ deposit_cad: string | null; service_name: string }>('SELECT deposit_cad, service_name FROM visits WHERE id = $1', [r.visit_id]);
        const deposit = Number(v?.deposit_cad ?? 0);
        await notify(tx, {
          audience: 'customer',
          customerId: r.customer_id,
          template,
          // The new time isn't named: nothing here proves which time Fresha now has ("Open your visit to see the new time").
          // R5-NTF-1: service + deposit amount so the cancel notice reads like NTF-04.
          data: {
            requestId: id,
            reference: r.reference,
            visitId: r.visit_id,
            service: v?.service_name ?? '',
            deposit: deposit > 0 ? '1' : '',
            depositAmount: deposit > 0 ? `$${Number.isInteger(deposit) ? deposit : deposit.toFixed(2)}` : '',
            ...(body.to === 'declined' ? { reason: body.reason } : {}),
          },
          now: t,
        });
      }
      return { ...toRequest(updated!), customerNotice };
    });
  });
}
