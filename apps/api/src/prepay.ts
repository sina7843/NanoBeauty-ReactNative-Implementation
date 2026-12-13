import type { BasketItem, Financing, Prepay, PrepayChoice, PrepayChoices, PrepayPlan, Settings } from '@nano/contracts';
import type { Config } from './config';
import type { PaymentMethodId } from './integrations';

export type DepositPayMethod = PaymentMethodId | 'etransfer';
/** Every way money can arrive: a provider method, Interac e-Transfer (manual) or clinic credit. */
export type PayMethod = PaymentMethodId | 'etransfer' | 'credit';
type Bnpl = 'klarna' | 'affirm';
const isBnpl = (m: PayMethod): m is Bnpl => m === 'klarna' || m === 'affirm';

/** What the selected payment provider can take, and whether it moves real money (the dev provider doesn't). */
export interface ProviderCaps {
  methods: readonly PaymentMethodId[];
  live: boolean;
  /** The provider's own Klarna / Affirm range, checked on the charged amount (fee included). Absent = no limit known. */
  financingOffered?: (method: Bnpl, chargedCents: number) => boolean;
}

const GLOBAL: Record<PaymentMethodId, keyof Settings['paymentMethods']> = { card: 'card', apple_pay: 'applePay', google_pay: 'googlePay', klarna: 'klarna', affirm: 'affirm' };
const DEPOSIT: Record<'card' | 'apple_pay' | 'google_pay', keyof Prepay['methods']> = { card: 'card', apple_pay: 'wallets', google_pay: 'wallets' };
const FULL: Record<'card' | 'apple_pay' | 'google_pay', 'card' | 'wallets'> = { card: 'card', apple_pay: 'wallets', google_pay: 'wallets' };
const CARDS = ['apple_pay', 'google_pay', 'card'] as const;
const BNPL = ['klarna', 'affirm'] as const;

export const toCents = (amountCAD: number) => Math.round(amountCAD * 100);
const cad = (cents: number) => cents / 100;

/** e-Transfer is offered only when it's switched on and the clinic has given the email to send to (STF-46). */
export const etransferReady = (p: Prepay) => p.etransfer.enabled && !!p.etransfer.email?.trim();

/** A provider method can be offered at all: switched on globally (STF-32), the provider takes it, and it moves real money (dev provider: local development and tests only, never faked elsewhere). */
const providerMethod = (settings: Pick<Settings, 'paymentMethods'>, provider: ProviderCaps, appEnv: Config['APP_ENV'], m: PaymentMethodId) =>
  (provider.live || appEnv === 'development') && provider.methods.includes(m) && settings.paymentMethods[GLOBAL[m]];

/**
 * Which methods a deposit offers: card / Apple Pay / Google Pay (global switch ∧ deposit switch ∧ provider), then
 * e-Transfer with an email. Klarna and Affirm are never offered for a deposit (D-QA-68), whatever the old switches say.
 */
export function depositMethods(settings: Pick<Settings, 'paymentMethods' | 'prepay'>, provider: ProviderCaps, appEnv: Config['APP_ENV']): DepositPayMethod[] {
  const out: DepositPayMethod[] = (['card', 'apple_pay', 'google_pay'] as const).filter((m) => providerMethod(settings, provider, appEnv, m) && settings.prepay.methods[DEPOSIT[m]]);
  if (etransferReady(settings.prepay)) out.push('etransfer');
  return out;
}

/** Safety rule (STF-46): turning prepay on needs a real way to pay: a live provider or e-Transfer with an email. */
export const hasRealPaymentMethod = (p: Prepay, provider: Pick<ProviderCaps, 'live'>) => provider.live || etransferReady(p);

// ---------- Totals (PAYMENT-RULES §1, §2; D-QA-60) ----------

/** A priced basket line. `cents` = null when the line is not exact (a `from` / consultation price with nothing fixed chosen). */
export interface PricedLine {
  serviceId: string;
  label: string;
  cents: number | null;
  exact: boolean;
}

/** The basket's exact total in cents, or null when any line (or the basket itself, "Not sure yet") has no exact price. */
export function exactTotal(lines: readonly PricedLine[]): number | null {
  if (!lines.length || lines.some((l) => !l.exact || l.cents === null)) return null;
  return lines.reduce((sum, l) => sum + l.cents!, 0);
}

/**
 * THE only place a total and the Klarna / Affirm processing fee are computed (D-QA-60): PAY-12, PAY-01, the amount
 * sent to Stripe and the receipt all read this. Integer cents:
 *   chargedCents = ceil((priceCents + fixedCents) × 10000 / (10000 − percentBasisPoints)); feeCents = charged − price.
 * Card, wallets, e-Transfer and clinic credit never carry a fee; nor does a fee that is off or 0% + $0.
 * `basket` is the priced lines (a package or gift card is one line).
 */
export function orderTotal(basket: readonly { cents: number | null }[], method: PayMethod, fee: Financing['fee']): { priceCents: number; feeCents: number; chargedCents: number } {
  const priceCents = basket.reduce((sum, l) => {
    if (l.cents === null) throw new Error('orderTotal needs an exact basket');
    return sum + l.cents;
  }, 0);
  const bp = Math.round(fee.percent * 100);
  const fixed = toCents(fee.fixedCAD);
  if (!isBnpl(method) || !fee.enabled || (bp === 0 && fixed === 0) || priceCents === 0) return { priceCents, feeCents: 0, chargedCents: priceCents };
  const n = (priceCents + fixed) * 10_000;
  const d = 10_000 - bp;
  const chargedCents = Math.floor((n + d - 1) / d); // integer ceil, no float rounding
  return { priceCents, feeCents: chargedCents - priceCents, chargedCents };
}

/**
 * The ONE Klarna / Affirm amount gate (PAYMENT-RULES §1), for prepayments, packages and gift cards alike: the price is
 * at least `prepay.financing.offerFromCAD` (checked on the price, before the fee) and the provider's own range takes
 * the charged amount (fee included). Replaces NANO-16's deposit-only `financingMinCAD` AND. Whether the method is
 * switched on and taken by the provider is the caller's rule (prepayments: `planMethods`; packages: STF-32 + provider).
 */
export function bnplOffered(m: Bnpl, priceCents: number, financing: Financing, provider: Pick<ProviderCaps, 'financingOffered'>): { offered: boolean; chargedCents: number } {
  const { chargedCents } = orderTotal([{ cents: priceCents }], m, financing.fee);
  return { offered: priceCents >= toCents(financing.offerFromCAD) && (provider.financingOffered?.(m, chargedCents) ?? true), chargedCents };
}

/** Methods for each prepayment plan (PAY-01 ctx deposit / full / financed). Financed also needs its STF-46 switches. */
export function planMethods(plan: PrepayPlan, priceCents: number, settings: Pick<Settings, 'paymentMethods' | 'prepay'>, provider: ProviderCaps, appEnv: Config['APP_ENV']): DepositPayMethod[] {
  const p = settings.prepay;
  if (plan === 'deposit') return depositMethods(settings, provider, appEnv);
  if (plan === 'full') {
    if (!p.payInFull.enabled) return [];
    const out: DepositPayMethod[] = CARDS.filter((m) => providerMethod(settings, provider, appEnv, m) && p.payInFull[FULL[m]]);
    if (p.payInFull.etransfer && etransferReady(p)) out.push('etransfer');
    return out;
  }
  if (!p.financing.enabled) return [];
  return BNPL.filter((m) => p.financing[m] && providerMethod(settings, provider, appEnv, m) && bnplOffered(m, priceCents, p.financing, provider).offered);
}

/**
 * PAY-12 (PAYMENT-RULES §1): which of deposit, full and financed are offered for this basket, in the order drawn, with
 * what each takes now. Not sure yet / not exact → the deposit only; an exact $0 → no payment step; an exact total at
 * or below the deposit → Pay in full only; Pay over time only from `offerFromCAD`, first (highlighted) from
 * `highlightFromCAD`, else last. The order endpoint refuses a plan this doesn't offer (409).
 */
export function prepayChoices(lines: readonly PricedLine[], settings: Pick<Settings, 'paymentMethods' | 'prepay'>, provider: ProviderCaps, appEnv: Config['APP_ENV']): PrepayChoices {
  const p = settings.prepay;
  const exact = exactTotal(lines);
  const depositCents = toCents(p.amountCAD);
  const view: PrepayChoices = {
    lines: lines.map((l) => ({ serviceId: l.serviceId, label: l.label, priceCAD: l.cents === null ? null : cad(l.cents), exact: l.exact })),
    exactCAD: exact === null ? null : cad(exact),
    skipPayment: false,
    reason: null,
    choices: [],
  };
  const deposit: PrepayChoice = { plan: 'deposit', amountCAD: p.amountCAD, valueCAD: p.amountCAD, highlighted: false, methods: depositMethods(settings, provider, appEnv) };
  if (exact === null) return { ...view, reason: lines.length ? 'notexact' : 'notsure', choices: [deposit] };
  if (exact === 0) return { ...view, skipPayment: true };
  const fullMethods = planMethods('full', exact, settings, provider, appEnv);
  const full: PrepayChoice | null = fullMethods.length ? { plan: 'full', amountCAD: cad(exact), valueCAD: cad(exact), highlighted: false, methods: fullMethods } : null;
  // At or below the deposit: Pay in full only (no deposit, no Pay over time). Without a pay-in-full method, the deposit holds it.
  if (exact <= depositCents) return { ...view, choices: [full ?? deposit] };
  const bnpl = planMethods('financed', exact, settings, provider, appEnv);
  const highlighted = exact >= toCents(p.financing.highlightFromCAD);
  // The Klarna / Affirm amount is the fee-inclusive total; Klarna and Affirm carry the same fee.
  const financed: PrepayChoice | null = bnpl.length
    ? { plan: 'financed', amountCAD: cad(orderTotal([{ cents: exact }], bnpl[0] as Bnpl, p.financing.fee).chargedCents), valueCAD: cad(exact), highlighted, methods: bnpl }
    : null;
  const rest = [full, deposit].filter((c): c is PrepayChoice => !!c);
  // Highlighted: first; otherwise listed last, plain. The deposit goes before Pay in full when nothing is highlighted
  // (board cart=small: deposit, then full).
  const ordered = financed ? (highlighted ? [financed, ...rest] : [deposit, ...(full ? [full] : []), financed]) : [deposit, ...(full ? [full] : [])];
  return { ...view, choices: ordered };
}

// ---------- Basket pricing ----------

type AreaRow = { name: string; price: number; kind: 'fixed' | 'from' };
export type ServicePriceRow = {
  id: string;
  name: string;
  status: string;
  book_via: string;
  price: { kind: string; amount?: number };
  per_area: boolean;
  areas: { women: AreaRow[]; men: AreaRow[]; maxAreasPerVisit: number } | null;
};

/**
 * Prices each basket line on what the customer chose (PAYMENT-RULES §1 "Exact total"): a line is exact when the
 * service price is `fixed` with nothing to choose, or when every chosen area / option / unit pack has a fixed price
 * (12D HIFU · Full face $550 although the service is "from $150"); otherwise (`from`, `range`, `perUnit`,
 * `consultation` with nothing fixed chosen, e.g. Mesotherapy) it is not exact. Throws a reason for a line that can't
 * be part of a visit; the caller maps it to the HTTP answer.
 */
export function priceBasket(items: readonly BasketItem[], services: readonly ServicePriceRow[]): PricedLine[] | { refused: 'contact' | 'unavailable' | 'areas' } {
  const lines: PricedLine[] = [];
  for (const item of items) {
    const s = services.find((x) => x.id === item.serviceId);
    if (!s || s.status !== 'live') return { refused: 'unavailable' };
    if (s.book_via === 'contact') return { refused: 'contact' };
    if (item.areas) {
      const offered = s.areas?.[item.areas.set] ?? [];
      const picked = item.areas.names.map((n) => offered.find((a) => a.name === n));
      if (!picked.length || picked.length > (s.areas?.maxAreasPerVisit ?? 0) || picked.some((a) => !a) || new Set(item.areas.names).size !== item.areas.names.length) return { refused: 'areas' };
      const rows = picked as AreaRow[];
      const exact = rows.every((a) => a.kind === 'fixed');
      lines.push({ serviceId: s.id, label: `${s.name} · ${item.areas.names.join(', ')}`, cents: exact ? rows.reduce((sum, a) => sum + toCents(a.price), 0) : null, exact });
      continue;
    }
    // Nothing chosen: exact only for a fixed price with nothing to choose (a per-area treatment needs its areas first).
    const exact = s.price.kind === 'fixed' && !s.per_area && typeof s.price.amount === 'number';
    lines.push({ serviceId: s.id, label: s.name, cents: exact ? toCents(s.price.amount!) : null, exact });
  }
  return lines;
}
