import { z } from 'zod';
import { bookViaSchema, careStepSchema, faqItemSchema, priceSchema, resultSchema } from './content';

// NANO-07 staff workspace core and content governance (STF-01–04, 08, 09, 12–14, 36, 38–42; ADMIN, D34–D36).
// Every write carries the version it was based on; a mismatch is 409 `conflict` and is never overwritten.

const isoTime = z.iso.datetime({ offset: true });
const version = z.number().int().positive();
export const ROLES = ['Owner', 'Editor', 'Front desk'] as const;
export const staffRoleSchema = z.enum(ROLES);

/** The editable part of a service (STF-03 sections; STF-40 FAQ). Live fields change only on publish. */
export const serviceDraftSchema = z.object({
  name: z.string().trim().min(2).max(80),
  categoryId: z.string().min(1).max(80),
  aliases: z.array(z.string().trim().min(1).max(40)).max(20),
  concerns: z.array(z.string().min(1).max(80)).max(20),
  description: z.string().trim().max(2000).nullable(),
  /** A promo price only ever comes from a live offer (NG-FE-9); it is never stored on the service. */
  price: priceSchema.refine((p) => p.kind !== 'promo', 'A promo price comes from a live offer.'),
  durationLabel: z.string().trim().max(40).nullable(),
  durationMin: z.number().int().positive().max(600).nullable(),
  /** `media:<id>` (STF-36) or a bundled image key. */
  photo: z
    .string()
    .regex(/^(media:[0-9a-f-]{36}|[a-z0-9-]{3,40})$/, 'Choose a photo from Media')
    .nullable(),
  professionals: z.array(z.string().min(1).max(80)).max(20),
  faq: z.array(faqItemSchema.extend({ q: z.string().trim().min(3).max(200), a: z.string().trim().min(3).max(2000) })).max(30),
  care: z.array(careStepSchema).max(20),
  /** live = bookable; unavailable = shown, not bookable. */
  visibility: z.enum(['live', 'unavailable']),
  /**
   * NANO-17 STF-03 "Quick facts", "What to expect" and "How customers book" (D-QA-71). Optional so an older app's save
   * doesn't wipe them: the API keeps the current value of any field a save leaves out.
   */
  facts: z
    .object({ duration: z.string().trim().max(40).optional(), discomfort: z.string().trim().max(40).optional(), sessions: z.string().trim().max(40).optional(), downtime: z.string().trim().max(40).optional() })
    .nullable()
    .optional(),
  /** A step being typed may be blank; publish leaves out steps without a title. */
  steps: z.array(z.object({ title: z.string().trim().max(60), text: z.string().trim().max(300) })).max(8).optional(),
  bookVia: bookViaSchema.optional(),
});
export type ServiceDraft = z.infer<typeof serviceDraftSchema>;

export const publishStateSchema = z.enum(['draft', 'review', 'live', 'unavailable', 'archived']);
export type PublishState = z.infer<typeof publishStateSchema>;

export const staffServiceRowSchema = z.object({
  id: z.string(),
  name: z.string(),
  categoryName: z.string().nullable(),
  state: publishStateSchema,
  /** Unpublished edits exist on top of the live version. */
  hasDraft: z.boolean(),
  price: priceSchema,
  archivedAt: isoTime.nullable(),
  /** Never published: may be deleted (D36). */
  deletable: z.boolean(),
  /** Upcoming booked visits (STF-39 "2 booked visits keep it") and all visits kept on an archived row (STF-02). */
  bookedVisits: z.number().int().optional(),
  keptVisits: z.number().int().optional(),
  version,
});
export type StaffServiceRow = z.infer<typeof staffServiceRowSchema>;

export const staffServiceSchema = z.object({
  id: z.string(),
  state: publishStateSchema,
  version,
  /** What staff are editing: the draft if one exists, otherwise the live fields. */
  draft: serviceDraftSchema,
  /** What customers see now; null while never published. */
  live: serviceDraftSchema.nullable(),
  /** High-risk fields that differ from live (price, price type) — they trigger the price-change notice. */
  highRiskChanges: z.array(z.string()),
  /** The live → draft change in words ("Price: $320 → $250"), listed in the publish confirm (STF-09, R4-STF-12). */
  changeLines: z.array(z.string()).optional(),
  /** Publish blockers, e.g. "Add a duration", "Add alt text for the photo". */
  missing: z.array(z.string()),
  /** The draft field each `missing` line is about (same order), so the form can mark it (N-STF-6). */
  missingFields: z.array(z.string()).optional(),
  waitingApproval: z.object({ id: z.string(), submittedByMe: z.boolean() }).nullable(),
  updatedAt: isoTime.nullable(),
  deletable: z.boolean(),
  /** Sample content awaiting the clinic (STF-40 "Sample answers · clinic to approve"). */
  sample: z.boolean().optional(),
});
export type StaffService = z.infer<typeof staffServiceSchema>;

export const versionedSchema = z.object({ version });
export const saveDraftSchema = z.object({ version, draft: serviceDraftSchema });
export const createServiceSchema = z.object({ draft: serviceDraftSchema });
export const publishResultSchema = z.object({
  /** published = customers see it now; waiting = needs a second approver (D35). */
  outcome: z.enum(['published', 'waiting']),
  service: staffServiceSchema,
});

export const categoryRowSchema = z.object({
  id: z.string(),
  name: z.string(),
  treatments: z.number().int(),
  archived: z.boolean(),
  deletable: z.boolean(),
  version,
  /** D-QA-33: an Editor's new category is a draft, a rename waits in review until the Owner approves. */
  state: z.enum(['live', 'draft', 'review', 'archived']).optional(),
  draftName: z.string().nullable().optional(),
});
export type CategoryRow = z.infer<typeof categoryRowSchema>;
export const categoryCreateSchema = z.object({ name: z.string().trim().min(2).max(60) });
export const categoryRenameSchema = z.object({ version, name: z.string().trim().min(2).max(60) });
export const moveServiceSchema = z.object({ version, categoryId: z.string().min(1).max(80) });

export const approvalSchema = z.object({
  id: z.string(),
  itemType: z.enum(['service', 'package', 'campaign', 'promo', 'professional', 'policy', 'article', 'home_layout', 'category']),
  itemId: z.string(),
  itemName: z.string(),
  summary: z.string(),
  fields: z.array(z.string()),
  submittedBy: z.string(),
  submittedByMe: z.boolean(),
  createdAt: isoTime,
});
export type Approval = z.infer<typeof approvalSchema>;
export const approvalsResponseSchema = z.object({
  secondApprover: z.boolean(),
  waiting: z.array(approvalSchema),
  /**
   * STF-08 "Recently published", newest first, one row per item: what happened (published / archived), the item kind
   * and, for a publish that changed fields, the change ("12D HIFU price $320 → $250", R5-STF-3).
   */
  recent: z.array(
    z.object({
      item: z.string(),
      by: z.string(),
      at: isoTime,
      action: z.enum(['published', 'archived']).optional(),
      itemType: z.string().optional(),
      change: z.object({ field: z.string(), oldValue: z.string().nullable(), newValue: z.string().nullable() }).nullable().optional(),
    }),
  ),
});
export const approvalDecisionSchema = z
  .object({ decision: z.enum(['approve', 'reject']), reason: z.string().trim().min(3).max(500).optional() })
  .refine((v) => v.decision === 'approve' || !!v.reason, { message: 'A reason is required to send it back', path: ['reason'] });

export const auditEntrySchema = z.object({
  id: z.string(),
  actor: z.string(),
  roles: z.string(),
  item: z.string(),
  /** The item's current name ("12D HIFU"); null when it no longer exists (N-STF-13). */
  itemName: z.string().nullable().optional(),
  /** The verb the line reads with: "published", "edited", "requested changes on"… (NG-ST-14). */
  action: z.string().optional(),
  field: z.string().nullable(),
  oldValue: z.string().nullable(),
  newValue: z.string().nullable(),
  reason: z.string().nullable(),
  device: z.string().nullable(),
  at: isoTime,
});
export type AuditEntry = z.infer<typeof auditEntrySchema>;

export const teamMemberSchema = z.object({
  id: z.string(),
  name: z.string().nullable(),
  phoneMasked: z.string(),
  roles: z.array(staffRoleSchema),
  status: z.enum(['active', 'invited', 'removed']),
  since: isoTime.nullable(),
  /** Invited: when the (latest) invite was sent and until when its link works (STF-38 "Sent 23 Sep…"). */
  invitedAt: isoTime.nullable().optional(),
  expiresAt: isoTime.nullable().optional(),
  /** Removed: when, by whom (first name), and the roles they had, to prefill "Give access again". */
  removedAt: isoTime.nullable().optional(),
  removedBy: z.string().nullable().optional(),
  lastRoles: z.array(staffRoleSchema).optional(),
});
export type TeamMember = z.infer<typeof teamMemberSchema>;
export const inviteSchema = z.object({ phone: z.string().min(7).max(32), roles: z.array(staffRoleSchema).min(1) });
export const rolesUpdateSchema = z.object({ roles: z.array(staffRoleSchema).min(1) });

export const mediaSchema = z.object({
  id: z.string(),
  filename: z.string(),
  altText: z.string().nullable(),
  rightsConfirmed: z.boolean(),
  status: z.enum(['draft', 'active', 'archived']),
  width: z.number().int().nullable(),
  height: z.number().int().nullable(),
  sizeBytes: z.number().int(),
  inUse: z.number().int(),
  version,
  createdAt: isoTime,
});
export type Media = z.infer<typeof mediaSchema>;
/** STF-48: one before/after pair with its consent switch (D-QA-64). Only the Owner changes it. */
export const staffResultSchema = resultSchema.extend({ serviceName: z.string(), consentConfirmed: z.boolean(), confirmedAt: isoTime.nullable() });
export type StaffResult = z.infer<typeof staffResultSchema>;
export const resultConsentSchema = z.object({ consent: z.boolean() });

/** STF-32 / STF-01: an open question for the clinic written by the content import (CONTENT-IMPORT §6). */
export const contentFlagSchema = z.object({
  id: z.string(),
  entity: z.enum(['clinic', 'service', 'package', 'professional', 'media']),
  entityId: z.string().nullable(),
  note: z.string(),
  createdAt: isoTime,
});
export type ContentFlag = z.infer<typeof contentFlagSchema>;

export const mediaUploadSchema = z.object({
  filename: z.string().trim().min(1).max(120),
  contentType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  /** Base64 file contents (development storage; max ~5 MB). */
  data: z.string().min(10).max(7_000_000),
  width: z.number().int().positive().max(20000).optional(),
  height: z.number().int().positive().max(20000).optional(),
});
export const mediaUpdateSchema = z.object({ version, altText: z.string().trim().max(250).nullable(), rightsConfirmed: z.boolean() });

// ---------- Import (STF-41/42) ----------

export const importFieldSchema = z.enum(['name', 'category', 'price', 'duration', 'description']);
export type ImportField = z.infer<typeof importFieldSchema>;
export const importCreateSchema = z.object({ filename: z.string().trim().min(1).max(120), csv: z.string().min(1).max(2_000_000) });
export const importSchema = z.object({
  id: z.string(),
  filename: z.string(),
  header: z.array(z.string()),
  rowCount: z.number().int(),
  /** Column header chosen for each field, or null when not matched. */
  mapping: z.record(importFieldSchema, z.string().nullable()),
  missingRequired: z.array(importFieldSchema),
  status: z.enum(['draft', 'published']),
});
export type ImportJob = z.infer<typeof importSchema>;
export const importMappingSchema = z.object({ mapping: z.record(importFieldSchema, z.string().nullable()) });
export const importRowSchema = z.object({
  index: z.number().int(),
  name: z.string(),
  category: z.string(),
  /** conflict = the service has unpublished edits or a waiting approval; the import leaves it alone. */
  kind: z.enum(['new', 'changed', 'unchanged', 'duplicate', 'invalid', 'conflict']),
  /** Changed: what differs, e.g. "price $55 → $50 per area". Invalid: why. */
  detail: z.string().nullable(),
  matchId: z.string().nullable(),
  decision: z.enum(['keep', 'replace', 'both', 'skip']).nullable(),
  /** TAB-07 table: the price as customers read it and the duration in minutes, when the file has them. */
  price: z.string().nullable().optional(),
  minutes: z.number().int().nullable().optional(),
});
export type ImportRow = z.infer<typeof importRowSchema>;
export const importReviewSchema = z.object({
  import: importSchema,
  /** "IMP-0003" (STF-42 published). */
  reference: z.string().optional(),
  rows: z.array(importRowSchema),
  counts: z.object({ new: z.number().int(), changed: z.number().int(), duplicate: z.number().int(), unresolved: z.number().int(), invalid: z.number().int(), conflict: z.number().int() }),
  result: z
    .object({
      created: z.number().int(),
      updated: z.number().int(),
      skipped: z.number().int(),
      waiting: z.number().int(),
      /** New services still missing details (e.g. a duration): saved as drafts to finish in Services (NG-ST-1). */
      keptAsDraft: z.array(z.object({ id: z.string(), name: z.string(), missing: z.array(z.string()) })).optional(),
    })
    .nullable(),
});
export type ImportReview = z.infer<typeof importReviewSchema>;
export const importDecisionsSchema = z.object({ decisions: z.record(z.string().regex(/^\d+$/), z.enum(['keep', 'replace', 'both', 'skip'])) });

export const staffSummarySchema = z.object({
  myWaiting: z.number().int(),
  waitingApprovals: z.number().int(),
  secondApprover: z.boolean(),
  /** STF-01 "e-Transfers to confirm" (PREPAY 14): holders of prepay.etransfer.confirm only, null for everyone else. */
  etransfers: z.object({ pending: z.number().int(), overdue: z.number().int() }).nullable().optional(),
});
