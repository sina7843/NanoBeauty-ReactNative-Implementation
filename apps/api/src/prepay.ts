import type { Prepay, Settings } from '@nano/contracts';
import type { Config } from './config';
import type { PaymentMethodId } from './integrations';

export type DepositPayMethod = PaymentMethodId | 'etransfer';

/** What the selected payment provider can take, and whether it moves real money (the dev provider doesn't). */
export interface ProviderCaps {
  methods: readonly PaymentMethodId[];
  live: boolean;
}

const GLOBAL: Record<PaymentMethodId, keyof Settings['paymentMethods']> = { card: 'card', apple_pay: 'applePay', google_pay: 'googlePay', klarna: 'klarna', affirm: 'affirm' };
const DEPOSIT: Record<PaymentMethodId, keyof Prepay['methods']> = { card: 'card', apple_pay: 'wallets', google_pay: 'wallets', klarna: 'klarna', affirm: 'affirm' };

/** e-Transfer is offered only when it's switched on and the clinic has given the email to send to (STF-46). */
export const etransferReady = (p: Prepay) => p.etransfer.enabled && !!p.etransfer.email?.trim();

/**
 * Which methods a deposit offers (NANO-16 phase 1): global switch (STF-32) ∧ deposit switch (STF-46) ∧ provider
 * capability. Dev-provider methods are offered only in local development/tests (APP_ENV=development); elsewhere
 * their rows are hidden, never faked. e-Transfer is deposit-only and needs an email.
 * Klarna/Affirm eligibility for the amount (financingMinCAD, provider ranges) is decided where the amount is known.
 */
export function depositMethods(settings: Pick<Settings, 'paymentMethods' | 'prepay'>, provider: ProviderCaps, appEnv: Config['APP_ENV']): DepositPayMethod[] {
  const providerOk = provider.live || appEnv === 'development';
  const out: DepositPayMethod[] = (Object.keys(GLOBAL) as PaymentMethodId[]).filter(
    (m) => providerOk && provider.methods.includes(m) && settings.paymentMethods[GLOBAL[m]] && settings.prepay.methods[DEPOSIT[m]],
  );
  if (etransferReady(settings.prepay)) out.push('etransfer');
  return out;
}

/** Safety rule (STF-46): turning prepay on needs a real way to pay: a live provider or e-Transfer with an email. */
export const hasRealPaymentMethod = (p: Prepay, provider: Pick<ProviderCaps, 'live'>) => provider.live || etransferReady(p);
