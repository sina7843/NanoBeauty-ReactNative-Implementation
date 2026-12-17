import { attemptSchema, type Attempt } from '@nano/contracts';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Redirect, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { space } from '@nano/design-tokens';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ApiError } from '../../api/client';
import { useAuth } from '../../auth/AuthProvider';
import { SignInGate } from '../../auth/SignInGate';
import { AsyncStatus, Button, Screen, Text } from '../../components';
import { PREPAY_STATUS_KEY } from '../../payments/prepay';
import { t } from '../../i18n';
import { amountBand, analytics } from '../../lib/analytics';
import { OLD_LINK_HREF } from '../../navigation/routes';
import { giftDraft } from '../../payments/giftDraft';
import { clearPendingPayment } from '../../payments/pendingPayment';
import { haptics } from '../../platform/haptics';
import { centsExact, useOrder } from '../../payments/queries';
import { useTheme } from '../../theme/ThemeProvider';

const POLL_MS = 2000;
/** After this the screen says "still checking" (PAY-08) — never "failed" or "paid" on a guess. */
const CHECKING_AFTER_MS = 30_000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** `/pay/status` — PAY-04 waiting, PAY-05 paid, PAY-06 declined, PAY-07 cancelled, PAY-08 still checking. */
export default function PayStatus() {
  const { attempt, order } = useLocalSearchParams<{ attempt?: string; order?: string }>();
  const { status } = useAuth();
  return (
    <>
      {/* PAY-04…08: no top bar (status-bar spacer only), no back gesture; actions pinned at the bottom (N-PAY-3). */}
      <Stack.Screen options={{ title: t('pay.title'), headerShown: false, gestureEnabled: false }} />
      {status !== 'signedIn' ? (
        <Screen>
          <SignInGate>{null}</SignInGate>
        </Screen>
      ) : attempt && order && UUID.test(attempt) && UUID.test(order) ? (
        <Status attemptId={attempt} orderId={order} />
      ) : (
        <Redirect href={OLD_LINK_HREF} />
      )}
    </>
  );
}

/** A result (PAY-05…08): content starts 96 pt down, actions in the pinned footer. */
function Result({ children, actions }: { children: ReactNode; actions: ReactNode }) {
  return (
    // R5-DS-2: the boards' plain footer (page background, no surface or border).
    <Screen footerVariant="plain" footer={<View style={styles.actions}>{actions}</View>}>
      <View style={styles.result}>{children}</View>
    </Screen>
  );
}

function Status({ attemptId, orderId }: { attemptId: string; orderId: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { session } = useAuth();
  const { colors } = useTheme();
  const order = useOrder(orderId).data;
  const [since] = useState(() => Date.now());
  const [now, setNow] = useState(since);
  const reported = useRef(false);
  const status = useQuery({
    queryKey: ['attempt', attemptId],
    queryFn: async (): Promise<Attempt> => attemptSchema.parse((await session.authed(`/v1/payments/attempts/${attemptId}`)).body),
    refetchInterval: (q) => (['requires_action', 'processing'].includes((q.state.data as Attempt | undefined)?.status ?? 'processing') ? POLL_MS : false),
    retry: (count, error) => !(error instanceof ApiError && error.code === 'not_found') && count < 3,
    gcTime: 0,
  });
  const a = status.data;
  const open = !a || a.status === 'requires_action' || a.status === 'processing';
  useEffect(() => {
    if (!open) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [open]);

  useEffect(() => {
    if (!a || open || reported.current) return;
    reported.current = true;
    clearPendingPayment();
    // Guideline 06: one success haptic when the provider confirms, one error haptic on a decline (ref-guarded).
    if (a.status === 'succeeded') haptics.confirmed();
    else if (a.status === 'declined') haptics.failed();
    if (a.status === 'succeeded') {
      if (order?.kind === 'gift') giftDraft.clear();
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
      queryClient.invalidateQueries({ queryKey: ['inbox'] });
      queryClient.invalidateQueries({ queryKey: PREPAY_STATUS_KEY });
      const band = order ? amountBand(order.amountCents) : undefined;
      analytics.track('payment_succeeded', { context: order?.kind ?? 'unknown', method: a.method, ...(band ? { amount_band: band } : {}) });
      if (order?.kind === 'gift') analytics.track('gift_purchased', { ...(band ? { amount_band: band } : {}), scheduled: order.detail?.includes(' · sends ') ?? false });
      if (order?.kind === 'package') analytics.track('package_purchased', { method: a.method });
    } else {
      analytics.track('payment_failed', { context: order?.kind ?? 'unknown', method: a.method, reason: a.status === 'cancelled' ? 'cancelled' : 'declined' });
    }
  }, [a, open, order, queryClient]);

  if (status.error instanceof ApiError && status.error.code === 'not_found') {
    clearPendingPayment();
    return <Redirect href={OLD_LINK_HREF} />;
  }
  const help = (
    <Button variant="tertiary" icon="question" fullWidth onPress={() => router.push({ pathname: '/support/contact', params: { reference: a?.reference, topic: t('pay.topic') } })}>
      {t('pay.help')}
    </Button>
  );
  // F5: PAY-09 is pushed over PAY-05, so its back returns here (not to whatever opened the pay modal).
  const openReceipt = () => router.push({ pathname: '/pay/receipt/[id]', params: { id: orderId } });
  // R4-PAY-1: back to the PAY-01 already in the stack, never a second one on top.
  const chooseMethod = () => router.dismissTo({ pathname: '/pay/method', params: { order: orderId } });
  // NANO-16 ctx=deposit (PAY-05/06/07): deposit copy and CTAs; every other order keeps today's screens.
  // NANO-17: a full or financed prepayment shares the paid screen (PAY-05 ctx full / financed) and the generic failures.
  const prepaid = order?.kind === 'deposit';
  const plan = prepaid ? (order.plan ?? 'deposit') : null;
  const deposit = plan === 'deposit';
  const home = (
    <Button variant="tertiary" fullWidth onPress={() => router.dismissTo('/home')}>
      {t('pay.deposit.cancelled.home')}
    </Button>
  );

  if (a?.status === 'succeeded' && prepaid) {
    return (
      <Result
        actions={
          <>
            {/* "Book in Fresha" → BKG-08, which still passes the server's gate (D-QA-44). */}
            <Button size="lg" iconAfter="arrow-square-out" fullWidth onPress={() => router.dismissTo('/book/fresha')}>
              {t('pay.deposit.paid.book')}
            </Button>
            <Button variant="tertiary" fullWidth onPress={() => router.dismissTo('/home')}>
              {t('pay.deposit.paid.later')}
            </Button>
            <Button
              variant="tertiary"
              icon="receipt"
              fullWidth
              onPress={openReceipt}
            >
              {t('pay.paid.receipt')}
            </Button>
          </>
        }
      >
        <AsyncStatus
          state="success"
          title={plan === 'financed' ? t('pay.financed.paid.title', { provider: a.methodLabel ?? t(`pay.method.${a.method}`) }) : t(plan === 'full' ? 'pay.full.paid.title' : 'pay.deposit.paid.title')}
          reference={a.reference}
        >
          <Text variant="body" strong>
            {/* Financed: what Klarna / Affirm charged (fee included); every other plan: the value paid. */}
            {t('pay.deposit.paid.line', { amount: centsExact(plan === 'financed' ? (order.chargedCents ?? order.amountCents) : order.amountCents), method: a.methodLabel ?? t(`pay.method.${a.method}`) })}
          </Text>
          {`\n${plan === 'financed' ? t('pay.financed.paid.body', { provider: a.methodLabel ?? t(`pay.method.${a.method}`) }) : t(plan === 'full' ? 'pay.full.paid.body' : 'pay.deposit.paid.body')}`}
        </AsyncStatus>
      </Result>
    );
  }
  if (a?.status === 'succeeded') {
    return (
      <Result
        actions={
          <>
            <Button size="lg" fullWidth onPress={() => router.dismissTo('/wallet')}>
              {t('pay.continue')}
            </Button>
            <Button
              variant="tertiary"
              icon="receipt"
              fullWidth
              onPress={openReceipt}
            >
              {t('pay.paid.receipt')}
            </Button>
          </>
        }
      >
        <AsyncStatus state="success" title={t('pay.paid.title')} reference={a.reference}>
          {order ? t('pay.paid.body', { amount: centsExact(order.amountCents), kind: t(`pay.paid.kind.${order.kind}`), method: a.methodLabel ?? t(`pay.method.${a.method}`) }) : undefined}
        </AsyncStatus>
      </Result>
    );
  }
  if (a?.status === 'declined') {
    return (
      <Result
        actions={
          <>
            <Button size="lg" fullWidth onPress={chooseMethod}>
              {t('pay.declined.other')}
            </Button>
            {help}
          </>
        }
      >
        {/* PAY-06: AsyncStatus failed with no reference (help still carries it to SUP-03). */}
        <AsyncStatus state="failed" title={t('pay.declined.title')}>
          {deposit ? `${t('pay.deposit.declined.body')}\n${t('pay.deposit.declined.extra')}` : t('pay.declined.body')}
        </AsyncStatus>
      </Result>
    );
  }
  if (a?.status === 'cancelled') {
    return (
      <Result
        actions={
          deposit ? (
            <>
              <Button size="lg" fullWidth onPress={chooseMethod}>
                {t('pay.deposit.cancelled.pay')}
              </Button>
              {home}
            </>
          ) : (
            <>
              <Button size="lg" fullWidth onPress={chooseMethod}>
                {t('pay.cancelled.choose')}
              </Button>
              {/* NF-10 (PAY-07 ctx=other): a full or financed prepayment also offers the board's "Cancel booking" → Home. */}
              {prepaid ? (
                <Button variant="tertiary" fullWidth onPress={() => router.dismissTo('/home')}>
                  {t('pay.cancelled.cancelBooking')}
                </Button>
              ) : null}
            </>
          )
        }
      >
        <AsyncStatus state="failed" title={t('pay.cancelled.title')}>
          {/* PAY-07 names the provider the person left (Klarna / Affirm). */}
          {deposit
            ? t('pay.deposit.cancelled.body')
            : a.method === 'klarna' || a.method === 'affirm'
              ? t('pay.cancelled.body', { provider: t(`pay.method.${a.method}`) })
              : t('pay.cancelled.bodyNoProvider')}
        </AsyncStatus>
      </Result>
    );
  }
  if (now - since >= CHECKING_AFTER_MS || status.isError) {
    return (
      <Result
        actions={
          <>
            <Button size="lg" icon="arrow-clockwise" fullWidth loading={status.isFetching} onPress={() => status.refetch()}>
              {t('pay.checkAgain')}
            </Button>
            {/* NG-WP-3: a Klarna/Affirm page or bank check left open: the person can still pick another way to pay
                (a new attempt first settles or cancels this one on the server, so nothing is charged twice). */}
            {a?.status === 'requires_action' ? (
              <Button
                variant="secondary"
                fullWidth
                onPress={() => {
                  clearPendingPayment();
                  chooseMethod();
                }}
              >
                {t('pay.provider.other')}
              </Button>
            ) : null}
            {help}
          </>
        }
      >
        <AsyncStatus state="timeout" title={t('pay.checking.title')} reference={a?.reference}>
          {t('pay.checking.body')}
        </AsyncStatus>
      </Result>
    );
  }
  // A card that needs the bank's check (3-D Secure) waits here while the person finishes it (PAY-02 verify).
  const verifying = a?.status === 'requires_action' && a.method === 'card';
  // PAY-04: vertically centred, no actions.
  return (
    <SafeAreaView style={[styles.pending, { backgroundColor: colors.bg }]}>
      <AsyncStatus state="pending" title={verifying ? t('pay.verify.title') : t('pay.waiting.title')}>
        {verifying ? t('pay.verify.body') : t('pay.waiting.body')}
      </AsyncStatus>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  result: { paddingTop: 96 },
  actions: { gap: space['1'] },
  pending: { flex: 1, justifyContent: 'center', paddingHorizontal: space['5'] },
});
