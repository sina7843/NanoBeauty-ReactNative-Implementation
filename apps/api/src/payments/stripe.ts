import Stripe from 'stripe';
import type { Config } from '../config';
import type { FailureReason, PaymentMethodId, PaymentProvider, PaymentStatus, ProviderEvent, ProviderPayment } from '../integrations';

// Stripe adapter (D-QA-46, NANO-16 phase 7). PaymentIntents in CAD. Card / Apple Pay / Google Pay are confirmed on the
// device with @stripe/stripe-react-native using the intent's client secret; Klarna / Affirm are confirmed here and
// the customer finishes on the provider's page (PAY-03), coming back to /pay/status through `return_url`.
// NOT TESTED AGAINST STRIPE: there are no keys yet. Unit tests use a mocked client only.

/** The part of the Stripe client this adapter calls. The real `Stripe` instance satisfies it; tests pass a mock. */
export interface StripeClient {
  paymentIntents: {
    create(params: Stripe.PaymentIntentCreateParams, options?: Stripe.RequestOptions): Promise<Stripe.PaymentIntent>;
    retrieve(id: string, params?: Stripe.PaymentIntentRetrieveParams): Promise<Stripe.PaymentIntent>;
    cancel(id: string): Promise<Stripe.PaymentIntent>;
  };
  refunds: {
    create(params: Stripe.RefundCreateParams, options?: Stripe.RequestOptions): Promise<Stripe.Refund>;
    retrieve(id: string): Promise<Stripe.Refund>;
  };
  webhooks: Pick<Stripe.Webhooks, 'constructEvent'>;
}

/**
 * Stripe's CAD amount ranges for financing in Canada, in cents, checked on the CHARGED amount (processing fee
 * included). MUST be re-checked with Stripe (and the clinic's account) before going live: Stripe's limits change and
 * these were not confirmed with a live account. Affirm: $50 to $30,000 CAD (Pay in 4 $50–500, monthly $100–30,000).
 * Klarna (Canada): conservative $50 to $10,000 until Stripe confirms the clinic's range (Pay in 4 from $1, financing
 * up to $10,000). NANO-17: the clinic's `prepay.financing.offerFromCAD` ($500) gates every Klarna / Affirm offer on
 * the price, for prepayments, packages and gift cards alike (`bnplOffered` in ../prepay.ts, PAYMENT-RULES §1).
 */
export const FINANCING_RANGES_CENTS: Record<'klarna' | 'affirm', { min: number; max: number }> = {
  affirm: { min: 5_000, max: 3_000_000 },
  klarna: { min: 5_000, max: 1_000_000 },
};

const BRANDS: Record<string, string> = { visa: 'Visa', mastercard: 'Mastercard', amex: 'Amex', discover: 'Discover', jcb: 'JCB', unionpay: 'UnionPay', diners: 'Diners Club' };

const failureOf = (err: Stripe.PaymentIntent.LastPaymentError | null | undefined): FailureReason => {
  if (!err) return 'declined';
  if (err.decline_code === 'insufficient_funds') return 'insufficient_funds';
  if (err.code === 'expired_card' || err.decline_code === 'expired_card') return 'expired_card';
  return err.type === 'card_error' ? 'declined' : 'provider_error';
};

/**
 * Stripe status → our vocabulary. `requires_payment_method` after a failed try is a decline; before any try it is an
 * intent waiting for the customer (the card sheet or wallet hasn't been used yet), so it stays `requires_action`.
 */
export function mapStatus(pi: Pick<Stripe.PaymentIntent, 'status' | 'last_payment_error'>): { status: PaymentStatus; failureReason?: FailureReason } {
  switch (pi.status) {
    case 'succeeded':
      return { status: 'succeeded' };
    case 'processing':
    case 'requires_capture': // automatic capture is used; treat a held authorisation as still in progress
      return { status: 'processing' };
    case 'canceled':
      return { status: 'cancelled', failureReason: 'cancelled' };
    case 'requires_payment_method':
      return pi.last_payment_error ? { status: 'declined', failureReason: failureOf(pi.last_payment_error) } : { status: 'requires_action' };
    default: // requires_action, requires_confirmation
      return { status: 'requires_action' };
  }
}

function cardOf(pi: Stripe.PaymentIntent): ProviderPayment['card'] {
  const pm = pi.payment_method;
  const card = pm && typeof pm === 'object' ? pm.card : null;
  return card ? { brand: BRANDS[card.brand] ?? card.brand, last4: card.last4 } : undefined;
}

const refundStatus = (r: Pick<Stripe.Refund, 'status'>): 'pending' | 'succeeded' | 'failed' =>
  r.status === 'succeeded' ? 'succeeded' : r.status === 'failed' || r.status === 'canceled' ? 'failed' : 'pending';

export function createStripePayments(options: {
  client: StripeClient;
  webhookSecret: string;
  publishableKey: string;
  /** App URL scheme for this tier (app.config.ts VARIANTS), used for the Klarna/Affirm `return_url`. */
  appScheme: string;
  capabilities?: PaymentMethodId[];
}): PaymentProvider {
  const { client, webhookSecret, appScheme } = options;
  const capabilities = options.capabilities ?? ['card', 'apple_pay', 'google_pay', 'klarna', 'affirm'];

  async function getStatus(providerRef: string): Promise<ProviderPayment> {
    const pi = await client.paymentIntents.retrieve(providerRef, { expand: ['payment_method'] });
    const mapped = mapStatus(pi);
    const card = cardOf(pi);
    return { ...mapped, ...(card ? { card } : {}) };
  }

  return {
    live: true,
    publishableKey: options.publishableKey,
    capabilities: () => capabilities,
    financingOffered: (method, amountCents) => amountCents >= FINANCING_RANGES_CENTS[method].min && amountCents <= FINANCING_RANGES_CENTS[method].max,
    financingMinimumCents: (method) => FINANCING_RANGES_CENTS[method].min,
    async createIntent({ idempotencyKey, amountCents, context, method, orderId, attemptId, customerEmail }) {
      const bnpl = method === 'klarna' || method === 'affirm';
      const metadata: Record<string, string> = { context, method, ...(orderId ? { orderId } : {}), ...(attemptId ? { attemptId } : {}) };
      const params: Stripe.PaymentIntentCreateParams = {
        amount: amountCents,
        currency: 'cad',
        // Apple Pay and Google Pay are card wallets in Stripe: one card intent serves all three. (API 2026-11-18
        // renamed `payment_method_types` on create to `allowed_payment_method_types`.)
        allowed_payment_method_types: [bnpl ? method : 'card'],
        metadata,
      };
      if (bnpl) {
        const query = new URLSearchParams({ ...(attemptId ? { attempt: attemptId } : {}), ...(orderId ? { order: orderId } : {}) });
        Object.assign(params, {
          confirm: true,
          return_url: `${appScheme}://pay/status?${query.toString()}`,
          payment_method_data: { type: method, billing_details: { address: { country: 'CA' }, ...(customerEmail ? { email: customerEmail } : {}) } },
        } satisfies Partial<Stripe.PaymentIntentCreateParams>);
      }
      const pi = await client.paymentIntents.create(params, { idempotencyKey });
      return {
        providerRef: pi.id,
        status: mapStatus(pi).status,
        redirectUrl: pi.next_action?.redirect_to_url?.url ?? null,
        // Only the device that started the attempt gets it, and only for a client-side confirmation.
        clientSecret: bnpl ? null : pi.client_secret,
      };
    },
    // The device confirms card / wallet payments with the Stripe SDK; the API only reads back what happened.
    confirm: (providerRef) => getStatus(providerRef),
    getStatus,
    async cancel(providerRef) {
      // Stripe refuses to cancel a finished or processing intent; the following getStatus is the authoritative answer.
      await client.paymentIntents.cancel(providerRef).catch(() => undefined);
    },
    async refund({ providerRef, amountCents, idempotencyKey }) {
      const r = await client.refunds.create({ payment_intent: providerRef, amount: amountCents }, { idempotencyKey });
      return { refundRef: r.id, status: refundStatus(r) };
    },
    async getRefundStatus(refundRef) {
      return refundStatus(await client.refunds.retrieve(refundRef));
    },
    parseWebhook(rawBody, signature) {
      if (!signature) return null;
      let event: Stripe.Event;
      try {
        event = client.webhooks.constructEvent(rawBody, signature, webhookSecret);
      } catch {
        return null; // bad signature, stale timestamp or not JSON: rejected, nothing processed
      }
      const object = event.data.object as { id?: unknown; object?: unknown };
      const id = typeof object.id === 'string' ? object.id : '';
      const type: ProviderEvent['type'] = object.object === 'payment_intent' ? 'payment.updated' : object.object === 'refund' ? 'refund.updated' : 'ignored';
      return { eventId: event.id, providerRef: id, type };
    },
  };
}

/** Same scheme per tier as apps/mobile/app.config.ts VARIANTS. */
const SCHEMES: Record<Config['APP_ENV'], string> = { development: 'nanobeauty-dev', staging: 'nanobeauty-staging', production: 'nanobeauty' };

/**
 * The Stripe adapter replaces the dev provider only when STRIPE_SECRET_KEY is set (config then also requires the
 * publishable key and webhook secret). Without it the dev provider stays and `live` stays false.
 */
export function selectPayments(
  config: Pick<Config, 'APP_ENV' | 'STRIPE_SECRET_KEY' | 'STRIPE_PUBLISHABLE_KEY' | 'STRIPE_WEBHOOK_SECRET'>,
  fallback: PaymentProvider,
  makeClient: (secretKey: string) => StripeClient = (secretKey) => new Stripe(secretKey, { maxNetworkRetries: 2, appInfo: { name: 'nano-beauty-api' } }),
): PaymentProvider {
  if (!config.STRIPE_SECRET_KEY || !config.STRIPE_PUBLISHABLE_KEY || !config.STRIPE_WEBHOOK_SECRET) return fallback;
  return createStripePayments({
    client: makeClient(config.STRIPE_SECRET_KEY),
    webhookSecret: config.STRIPE_WEBHOOK_SECRET,
    publishableKey: config.STRIPE_PUBLISHABLE_KEY,
    appScheme: SCHEMES[config.APP_ENV],
  });
}
