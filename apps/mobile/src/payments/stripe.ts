import type * as StripeRN from '@stripe/stripe-react-native';

/**
 * Stripe on the device (D-QA-46, NANO-16 phase 7). Used only when the API names Stripe as the provider (the methods
 * response carries its publishable key); with the dev provider nothing here runs. Card details are typed into
 * Stripe's own sheet and Apple Pay / Google Pay into the system sheet: the app and the API never see card data.
 * The API stays the judge of the outcome: after the SDK returns, the status screen asks the API (PAY-04…08).
 *
 * Initialised imperatively with `initStripe` (what `StripeProvider` does) when a key is known, so nothing is set up
 * for the dev provider. NOT TESTED WITH REAL KEYS: there are none yet.
 */
type StripeModule = typeof StripeRN;

/** PLACEHOLDER Apple Pay merchant id (same as app.config.ts); the clinic registers its own with Apple and Stripe. */
export const APPLE_MERCHANT_ID = 'merchant.com.nanobeauty.app';
const MERCHANT_NAME = 'Nano Beauty';

let cached: StripeModule | null | undefined;
/**
 * The native SDK, or null where it isn't linked (a build without it). Loaded lazily and never throws, so a missing
 * native module can't crash the app; Expo Go testing then uses the card path of the dev provider only.
 */
export function stripeModule(): StripeModule | null {
  if (cached === undefined) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports -- lazy and guarded: the import itself throws without the native module
      cached = require('@stripe/stripe-react-native') as StripeModule;
    } catch {
      cached = null;
    }
  }
  return cached;
}

let initialisedFor: string | null = null;
async function ready(publishableKey: string): Promise<StripeModule | null> {
  const s = stripeModule();
  if (!s) return null;
  if (initialisedFor !== publishableKey) {
    try {
      await s.initStripe({ publishableKey, merchantIdentifier: APPLE_MERCHANT_ID });
      initialisedFor = publishableKey;
    } catch {
      return null;
    }
  }
  return s;
}

/** Google Pay's test environment for test keys (Stripe test mode); production only with live keys. */
const googleTestEnv = (publishableKey: string) => !publishableKey.startsWith('pk_live_');

/** Apple Pay / Google Pay usable on this device (false in Expo Go, simulators without a card, or without the SDK). */
export async function platformPaySupported(publishableKey: string): Promise<boolean> {
  const s = await ready(publishableKey);
  if (!s) return false;
  try {
    return await s.isPlatformPaySupported({ googlePay: { testEnv: googleTestEnv(publishableKey) } });
  } catch {
    return false;
  }
}

/** `submitted`: the sheet finished (paid, or the bank answers later); the API status decides. */
export type SheetResult = 'submitted' | 'canceled' | 'failed';
const outcome = (error: { code: unknown } | undefined): SheetResult => (!error ? 'submitted' : String(error.code) === 'Canceled' ? 'canceled' : 'failed');

/** PAY-02 with Stripe: Stripe's card sheet (card entry, validation and the bank's check are Stripe's). */
export async function payWithCardSheet(publishableKey: string, clientSecret: string): Promise<SheetResult> {
  const s = await ready(publishableKey);
  if (!s) return 'failed';
  const init = await s.initPaymentSheet({ paymentIntentClientSecret: clientSecret, merchantDisplayName: MERCHANT_NAME, defaultBillingDetails: { address: { country: 'CA' } } });
  if (init.error) return 'failed';
  return outcome((await s.presentPaymentSheet()).error);
}

/** Apple Pay / Google Pay sheet for the whole amount, in CAD. */
export async function payWithPlatform(publishableKey: string, clientSecret: string, amountCents: number): Promise<SheetResult> {
  const s = await ready(publishableKey);
  if (!s) return 'failed';
  const amount = (amountCents / 100).toFixed(2);
  const { error } = await s.confirmPlatformPayPayment(clientSecret, {
    applePay: { merchantCountryCode: 'CA', currencyCode: 'CAD', cartItems: [{ paymentType: s.PlatformPay.PaymentType.Immediate, label: MERCHANT_NAME, amount }] },
    googlePay: { testEnv: googleTestEnv(publishableKey), merchantName: MERCHANT_NAME, merchantCountryCode: 'CA', currencyCode: 'CAD' },
  });
  return outcome(error);
}
