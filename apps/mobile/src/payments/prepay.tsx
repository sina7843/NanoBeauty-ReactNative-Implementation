import { orderSchema, prepayStatusSchema, type Order, type PrepayStatus, type Settings } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { useQueryClient } from '@tanstack/react-query';
import { StyleSheet, View } from 'react-native';
import { ApiError } from '../api/client';
import { useAuth } from '../auth/AuthProvider';
import { newIdempotencyKey } from '../booking/visits';
import { Badge, Icon, Text, type IconName } from '../components';
import { t } from '../i18n';
import { useSettings } from '../settings/useSettings';
import { useAuthed, useWallet } from './queries';

/**
 * NANO-16 pay before booking (D-QA-43..52). Shared by BKG-01/10/12 and PAY-01 here, and by BKG-08, HOM-02 and
 * PAY-11 (phase 4b): one query for GET /v1/prepay/status, one place that decides the next booking step.
 */

export const PREPAY_STATUS_KEY = ['prepay', 'status'] as const;

/** Prepay applies only with the master switch on and the Fresha hand-off as the booking mode (inapp unchanged). */
export function prepayOn(settings: Pick<Settings, 'bookingMode'> & { prepay?: Settings['prepay'] } | undefined): boolean {
  return !!settings?.prepay?.enabled && (settings.bookingMode ?? 'handoff') === 'handoff';
}

/** GET /v1/prepay/status for the signed-in customer; only asked while prepay applies. */
export function usePrepayStatus() {
  const on = prepayOn(useSettings().data?.data.settings);
  return useAuthed(PREPAY_STATUS_KEY, '/v1/prepay/status', prepayStatusSchema, on);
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
  // A guest has no status yet (they sign in on PAY-01); a signed-in customer waits for status and Wallet.
  const ready = !on || auth !== 'signedIn' || ((!!status.data || status.isError) && (!!wallet.data || wallet.isError));
  return { on, plan, ready, amountCAD, creditCents, gate: settings?.prepay?.etransfer.gate ?? 'confirm', sample: settings?.sample !== false, status };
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

/** The small line above a booking button: lock + "Pay a $50 deposit now…", or wallet + "Your $95 credit covers…". */
export function PrepayNote({ icon, children, sample }: { icon: IconName; children: string; sample?: boolean }) {
  return (
    <View style={styles.note}>
      <Icon name={icon} size={16} tone="inkMuted" />
      <Text variant="caption" tone="inkMuted" style={styles.flex}>
        {children}
      </Text>
      {sample ? <Badge tone="sample">{t('badge.sample')}</Badge> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  note: { flexDirection: 'row', alignItems: 'center', gap: space['2'] },
  flex: { flex: 1 },
});
