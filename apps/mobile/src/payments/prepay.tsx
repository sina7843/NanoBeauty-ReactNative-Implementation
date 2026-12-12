import { orderSchema, prepayStatusSchema, type Order, type PrepayStatus, type Settings } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { ApiError } from '../api/client';
import { useAuth } from '../auth/AuthProvider';
import { basket } from '../booking/basket';
import { newIdempotencyKey } from '../booking/visits';
import { Badge, Icon, Text, type IconName } from '../components';
import { t } from '../i18n';
import { money } from '../i18n/format';
import { PRIVATE_PREFIX } from '../lib/private-cache';
import { useSettings } from '../settings/useSettings';
import { useWallet } from './queries';

/**
 * NANO-16 pay before booking (D-QA-43..52). Shared by BKG-01/10/12 and PAY-01 here, and by BKG-08, HOM-02 and
 * PAY-11 (phase 4b): one query for GET /v1/prepay/status, one place that decides the next booking step.
 */

export const PREPAY_STATUS_KEY = ['prepay', 'status'] as const;

/** Prepay applies only with the master switch on and the Fresha hand-off as the booking mode (inapp unchanged). */
export function prepayOn(settings: Pick<Settings, 'bookingMode'> & { prepay?: Settings['prepay'] } | undefined): boolean {
  return !!settings?.prepay?.enabled && (settings.bookingMode ?? 'handoff') === 'handoff';
}

/**
 * GET /v1/prepay/status for the signed-in customer; only asked while prepay applies. `pollMs` (PAY-11) re-asks while
 * an e-Transfer waits for the clinic; pushes NTF-13/14 also invalidate this key (NotificationBridge).
 */
export function usePrepayStatus(pollMs?: number) {
  const on = prepayOn(useSettings().data?.data.settings);
  const { status, session } = useAuth();
  return useQuery({
    queryKey: PREPAY_STATUS_KEY,
    queryFn: async () => prepayStatusSchema.parse((await session.authed('/v1/prepay/status')).body),
    enabled: on && status === 'signedIn',
    retry: (count, error) => !(error instanceof ApiError && ['not_found', 'unauthorized', 'forbidden', 'conflict'].includes(error.code)) && count < 2,
    refetchInterval: pollMs ? (q) => ((q.state.data as PrepayStatus | undefined)?.state === 'etransfer_pending' ? pollMs : false) : undefined,
  });
}

/** BKG-08 notpaid / PAY-11 notreceived "Pay $50 deposit" → PAY-01 for the first treatment in the visit, else BKG-01. */
export function payDepositHref(): Href {
  const service = basket.get()[0]?.serviceId;
  return service ? { pathname: '/pay/method', params: { service } } : '/book/service';
}

/**
 * HOM-02 "unbooked" = an unused deposit and no booking confirmed on BKG-09 since it was paid. Fresha has no API
 * (D-QA-44), so the only evidence is BKG-09's own check reaching confirmed / not visible: it records the deposit id
 * here (private cache, wiped on sign-out). A new deposit has a new id, so the card comes back for it.
 */
const BOOKED_KEY = `${PRIVATE_PREFIX}prepay.bookedDeposit`;
const BOOKED_QUERY = ['prepay', 'bookedDeposit'] as const;

export function useBookedDeposit(enabled = true) {
  return useQuery({ queryKey: BOOKED_QUERY, queryFn: async () => (await AsyncStorage.getItem(BOOKED_KEY).catch(() => null)) ?? '', enabled });
}

export async function markDepositBooked(queryClient: ReturnType<typeof useQueryClient>, depositId: string) {
  await AsyncStorage.setItem(BOOKED_KEY, depositId).catch(() => undefined);
  queryClient.setQueryData(BOOKED_QUERY, depositId);
}

/**
 * What the booking flow does before Fresha:
 * - off: today's flow (prepay off, inapp, or the server says not required);
 * - deposit: pay in the app (PAY-01);
 * - credit: clinic credit ≥ deposit pays it (D-QA-51, BKG-01 prepay=credit);
 * - paid: an unused deposit already opens the gate (BKG-08);
 * - pending: an e-Transfer is waiting for the clinic (PAY-11, or BKG-08 when the gate is `none`).
 */
export type PrepayPlan = 'off' | 'deposit' | 'credit' | 'paid' | 'pending';

export function prepayPlan(on: boolean, status: PrepayStatus | undefined, creditCents: number, amountCAD: number): PrepayPlan {
  if (!on || status?.required === false) return 'off';
  if (status?.state === 'paid') return 'paid';
  if (status?.state === 'etransfer_pending') return 'pending';
  return creditCents > 0 && creditCents >= Math.round(amountCAD * 100) ? 'credit' : 'deposit';
}

/** The plan with what the screens show: deposit amount (from the server, else settings) and the credit balance. */
export function usePrepay() {
  const settings = useSettings().data?.data.settings;
  const on = prepayOn(settings);
  const { status: auth } = useAuth();
  const status = usePrepayStatus();
  const wallet = useWallet(on);
  const amountCAD = status.data?.amountCAD ?? settings?.prepay?.amountCAD ?? 0;
  // Clinic credit you own with a confirmed balance (WAL-01 CreditRow); never counted while reconciling.
  const creditCents = on
    ? (wallet.data?.data.instruments ?? [])
        .filter((i) => i.kind === 'credit' && i.role === 'owner' && i.status === 'active')
        .reduce((sum, i) => sum + (i.balanceCents ?? 0), 0)
    : 0;
  const plan = prepayPlan(on, status.data, creditCents, amountCAD);
  const gate = settings?.prepay?.etransfer.gate ?? 'confirm';
  // A guest has no status yet (they sign in on PAY-01); a signed-in customer waits for status and Wallet.
  const ready = !on || auth !== 'signedIn' || ((!!status.data || status.isError) && (!!wallet.data || wallet.isError));
  return {
    on,
    plan,
    ready,
    amountCAD,
    creditCents,
    gate,
    sample: settings?.sample !== false,
    status,
    // F12 (BKG-12 `prepay=credit`): the deposit was moved from clinic credit ("Use credit and continue").
    paidFromCredit: plan === 'paid' && status.data?.deposit?.method === 'credit',
    pending: plan === 'pending' ? pendingStep(gate, money(status.data?.etransfer?.amountCAD ?? amountCAD)) : null,
  };
}

/**
 * F13, BKG-01 / BKG-10 `prepay=pending`: an e-Transfer the clinic hasn't confirmed yet. Gate `none` (board `continue`)
 * books now → BKG-08; gate `confirm` (board `wait`) waits for the clinic → PAY-11.
 */
export function pendingStep(gate: 'confirm' | 'none', amount: string): { note: string; label: string; href: Href; fresha: boolean } {
  return gate === 'none'
    ? { note: t('bkg.prepay.pendingContinue', { amount }), label: t('bkg.continueFresha'), href: '/book/fresha', fresha: true }
    : { note: t('bkg.prepay.pendingWait', { amount }), label: t('bkg.prepay.seeStatus'), href: '/pay/etransfer/status', fresha: false };
}

/**
 * F16 (D-QA-57): the ways to pay a deposit that BKG-12 step 1 names, from settings: global switch (STF-32) ∧ deposit
 * switch (STF-46), Klarna/Affirm only from `financingMinCAD`, e-Transfer only with an email. Mirrors the API's
 * `depositMethods`; provider capability can't be known before an order exists (PAY-01 then lists the API's methods).
 */
export function depositMethodNames(s: Pick<Settings, 'paymentMethods' | 'prepay'>, amountCAD: number): string[] {
  const g = s.paymentMethods;
  const p = s.prepay;
  const bnpl = amountCAD >= p.financingMinCAD;
  const names: [boolean, string][] = [
    [g.card && p.methods.card, t('how.deposit.card')],
    [g.applePay && p.methods.wallets, t('pay.method.apple_pay')],
    [g.googlePay && p.methods.wallets, t('pay.method.google_pay')],
    [g.klarna && p.methods.klarna && bnpl, t('pay.method.klarna')],
    [g.affirm && p.methods.affirm && bnpl, t('pay.method.affirm')],
    [p.etransfer.enabled && !!p.etransfer.email?.trim(), t('pay.method.etransfer')],
  ];
  return names.filter(([on]) => on).map(([, name]) => name);
}

/** "card, Apple Pay or Interac e-Transfer". */
export function orList(items: string[]): string {
  return items.length < 2 ? (items[0] ?? '') : t('how.deposit.or', { list: items.slice(0, -1).join(', '), last: items[items.length - 1]! });
}

/**
 * POST /v1/prepay/use-credit (D-QA-51). Resolves the new status; a 409 (not enough credit, prepay off, already paid)
 * just refreshes status and Wallet so the next screen decides from the server's truth. Other errors throw.
 */
export function useSpendCredit() {
  const { session } = useAuth();
  const queryClient = useQueryClient();
  return async (serviceId: string): Promise<PrepayStatus | null> => {
    try {
      const res = await session.authed('/v1/prepay/use-credit', { method: 'POST', body: { serviceId, idempotencyKey: newIdempotencyKey() } });
      const status = prepayStatusSchema.parse(res.body);
      queryClient.setQueryData(PREPAY_STATUS_KEY, status);
      return status;
    } catch (e) {
      if (!(e instanceof ApiError && ['NOT_ENOUGH_CREDIT', 'PREPAY_OFF', 'conflict'].includes(e.code))) throw e;
      return null;
    } finally {
      void queryClient.invalidateQueries({ queryKey: ['wallet'] });
      void queryClient.invalidateQueries({ queryKey: PREPAY_STATUS_KEY });
    }
  };
}

/** POST /v1/prepay/orders: the pending deposit order PAY-01 pays (idempotent per key). */
export async function createDepositOrder(authed: ReturnType<typeof useAuth>['session']['authed'], serviceId: string, idempotencyKey: string): Promise<Order> {
  return orderSchema.parse((await authed('/v1/prepay/orders', { method: 'POST', body: { serviceId, idempotencyKey } })).body);
}

/**
 * The small line above a booking button: lock + "Pay a $50 deposit now…" (muted), or the credit line (F11, BKG-01
 * `prepay=credit`): wallet in success, ink text, the `credit` amount ("$95") in body-strong weight.
 */
export function PrepayNote({ icon, children, sample, credit }: { icon: IconName; children: string; sample?: boolean; credit?: string }) {
  const at = credit ? children.indexOf(credit) : -1;
  return (
    <View style={styles.note}>
      <Icon name={icon} size={16} tone={credit ? 'success' : 'inkMuted'} />
      <Text variant="caption" tone={credit ? 'ink' : 'inkMuted'} style={styles.flex}>
        {credit && at >= 0 ? (
          <>
            {children.slice(0, at)}
            <Text variant="caption" tone="ink" strong style={styles.tabular}>
              {credit}
            </Text>
            {children.slice(at + credit.length)}
          </>
        ) : (
          children
        )}
      </Text>
      {sample ? <Badge tone="sample">{t('badge.sample')}</Badge> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  note: { flexDirection: 'row', alignItems: 'center', gap: space['2'] },
  flex: { flex: 1 },
  tabular: { fontVariant: ['tabular-nums'] },
});
