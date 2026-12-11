import { attemptSchema, prepayStatusSchema, type Attempt, type MethodOption, type PaymentMethod } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { useQuery } from '@tanstack/react-query';
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Linking, Platform, StyleSheet, View } from 'react-native';
import { ApiError } from '../../api/client';
import { useAuth } from '../../auth/AuthProvider';
import { SignInGate } from '../../auth/SignInGate';
import { Badge, Banner, Button, Icon, ListRow, OrderSummary, PaymentMethodRow, Screen, Skeleton, Text, WalletPayButton } from '../../components';
import { money } from '../../i18n/format';
import { createDepositOrder } from '../../payments/prepay';
import { newIdempotencyKey } from '../../booking/visits';
import { t } from '../../i18n';
import { HeaderBack } from '../../navigation/HeaderBack';
import { analytics } from '../../lib/analytics';
import { useIsStackRoot } from '../../navigation/headerOptions';
import { useIsOnline } from '../../lib/network';
import { savePendingPayment } from '../../payments/pendingPayment';
import { presentWalletPay } from '../../payments/provider';
import { payWithCardSheet, payWithPlatform, platformPaySupported } from '../../payments/stripe';
import { orderCaption, useMethods } from '../../payments/queries';
import { useSettings } from '../../settings/useSettings';
import { usePolicy } from '../../content/queries';

/**
 * `/pay/method?order=` — PAY-01 (package, gift, deposit; none). Methods come from settings AND the provider (PAY 12–14).
 * `/pay/method?service=` (NANO-16, from BKG-12): creates the pending deposit order for that treatment first, here
 * after sign-in, so nobody who backs out of BKG-01/BKG-12 leaves an order behind; then it reads `?order=` as usual.
 */
export default function PayMethod() {
  const { order, service } = useLocalSearchParams<{ order?: string; service?: string }>();
  const router = useRouter();
  // N-PAY-1: PAY-01 opens the payment modal, where iOS draws no back button; the board's is "Review".
  const root = useIsStackRoot();
  return (
    <>
      <Stack.Screen
        options={{
          title: t('pay.title'),
          headerLeft: root ? () => <HeaderBack label={t('gift.review')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/wallet'))} /> : undefined,
        }}
      />
      <SignInGate>{!order && service ? <NewDeposit serviceId={service} /> : <Choose orderId={order} />}</SignInGate>
    </>
  );
}

/**
 * POST /v1/prepay/orders, once per visit to this screen (one idempotency key). Prepay switched off meanwhile, or a
 * deposit already paid (409) → BKG-08, today's hand-off and the gate decide; a treatment that's gone → BKG-01.
 */
function NewDeposit({ serviceId }: { serviceId: string }) {
  const router = useRouter();
  const { session } = useAuth();
  const [key] = useState(newIdempotencyKey);
  const created = useQuery({
    queryKey: ['prepay', 'order', serviceId, key],
    queryFn: () => createDepositOrder((path, init) => session.authed(path, init), serviceId, key),
    retry: false,
    staleTime: Infinity,
  });
  const id = created.data?.id;
  const code = created.error instanceof ApiError ? created.error.code : null;
  const away = code === 'PREPAY_OFF' || code === 'conflict' ? '/book/fresha' : code === 'not_found' ? '/book/service' : null;
  useEffect(() => {
    if (id) router.setParams({ order: id });
    else if (away) router.replace(away);
  }, [id, away, router]);
  return (
    <Screen topInset={false}>
      {created.isError ? (
        <Banner tone="danger" title={t('error.title')} action={<Button variant="secondary" size="sm" onPress={() => created.refetch()}>{t('error.retry')}</Button>}>
          {t('error.body')}
        </Banner>
      ) : (
        <Skeleton lines={4} media={false} />
      )}
    </Screen>
  );
}

function Choose({ orderId }: { orderId: string | undefined }) {
  const router = useRouter();
  const online = useIsOnline();
  const { session } = useAuth();
  const bootstrap = useSettings().data?.data;
  const phone = bootstrap?.clinic.phone ?? null;
  const settings = bootstrap?.settings;
  const methods = useMethods(orderId);
  // R4-PAY-1: coming back from a failed payment, the methods (and their availability) are read again.
  const { refetch } = methods;
  useFocusEffect(
    useCallback(() => {
      void refetch();
    }, [refetch]),
  );
  // D-QA-46: with Stripe, Apple Pay / Google Pay show only where the device can really use them (never in Expo Go).
  const stripeKey = methods.data?.stripePublishableKey;
  const platformPay = useQuery({ queryKey: ['stripe', 'platformPay', stripeKey], queryFn: () => platformPaySupported(stripeKey!), enabled: !!stripeKey, staleTime: Infinity, retry: false });
  const [chosen, setChosen] = useState<PaymentMethod | null>(null);
  const [busy, setBusy] = useState<PaymentMethod | null>(null);
  const [failed, setFailed] = useState(false);
  // D-QA-54: the policy line's Sample badge goes once the clinic's booking policy is published (not sample).
  const bookingPolicy = usePolicy(methods.data?.order.kind === 'deposit' ? 'booking' : undefined);
  // A fresh key per tap: `busy` stops double taps, and the server settles or cancels any earlier open attempt
  // before starting a new one, so a retry after a cancelled sheet or hosted page can never charge twice.

  if (!methods.data) {
    return (
      <Screen topInset={false}>
        {methods.isError ? (
          <Banner tone="danger" title={t('error.title')} action={<Button variant="secondary" size="sm" onPress={() => methods.refetch()}>{t('error.retry')}</Button>}>
            {t('error.body')}
          </Banner>
        ) : (
          <Skeleton lines={4} media={false} />
        )}
      </Screen>
    );
  }
  const { order } = methods.data;
  const deposit = order.kind === 'deposit';
  // WP-18: Apple Pay only on iOS, Google Pay only on Android; both show as the wallet button, not a radio row.
  const walletHidden = !!stripeKey && platformPay.data !== true;
  const list = methods.data.methods.filter(
    (m): m is MethodOption & { method: PaymentMethod } =>
      m.method !== 'etransfer' &&
      !(m.method === 'apple_pay' && (Platform.OS !== 'ios' || walletHidden)) &&
      !(m.method === 'google_pay' && (Platform.OS !== 'android' || walletHidden)),
  );
  // NANO-16 PAY-01 ctx=deposit: Interac e-Transfer (manual, D-QA-47) is a ListRow in the same list (leader decision:
  // PaymentMethodRow has no e-Transfer kind); it opens PAY-10 instead of being selected.
  const etransfer = deposit && methods.data.methods.some((m) => m.method === 'etransfer' && m.available);
  const wallet = list.find((m) => m.method === 'apple_pay' || m.method === 'google_pay');
  const rows = list.filter((m) => m !== wallet);
  const available = list.filter((m) => m.available);
  const selected = chosen ?? rows.find((m) => m.available)?.method ?? null;
  const prepay = settings?.prepay;
  // D-QA-52 board wording for a deposit under the Klarna/Affirm minimum: "Only for payments over $200".
  const detail = (m: MethodOption & { method: PaymentMethod }) =>
    m.method === 'card'
      ? t('pay.method.cardSub')
      : deposit && !m.available && (m.method === 'klarna' || m.method === 'affirm') && prepay && order.amountCents < Math.round(prepay.financingMinCAD * 100)
        ? t('pay.deposit.bnplMin', { amount: money(prepay.financingMinCAD) })
        : m.note;

  if (order.status !== 'pending') {
    return (
      <Screen topInset={false}>
        <Banner tone="info" title={t('pay.alreadyPaid')} />
        <Button onPress={() => router.replace({ pathname: '/pay/receipt/[id]', params: { id: order.id } })}>{t('pay.paid.receipt')}</Button>
      </Screen>
    );
  }

  async function go(method: PaymentMethod | null) {
    if (!method) return;
    setBusy(method);
    setFailed(false);
    try {
      const res = await session.authed(`/v1/orders/${order.id}/attempts`, { method: 'POST', body: { method, idempotencyKey: newIdempotencyKey() } });
      const attempt: Attempt = attemptSchema.parse(res.body);
      analytics.track('payment_started', { context: order.kind, method });
      const params = { attempt: attempt.id, order: order.id };
      // WP-1: the relaunch marker is saved only once a payment is actually submitted (card confirm on PAY-02,
      // the provider page opened on PAY-03, or a wallet token below), never for a form or sheet left unpaid.
      const submitted = () => savePendingPayment({ attemptId: attempt.id, orderId: order.id, startedAt: Date.now() });
      if (attempt.status !== 'requires_action') {
        await submitted();
        router.replace({ pathname: '/pay/status', params });
      } else if (stripeKey && method !== 'klarna' && method !== 'affirm') {
        // Stripe card / Apple Pay / Google Pay: confirmed on the device with the SDK, then the API reports the result.
        if (!attempt.clientSecret) throw new Error('Stripe attempt without a client secret');
        const result = method === 'card' ? await payWithCardSheet(stripeKey, attempt.clientSecret) : await payWithPlatform(stripeKey, attempt.clientSecret, order.amountCents);
        if (result !== 'submitted') {
          // Sheet closed (or couldn't open): nothing was taken; the provider confirms when the attempt is cancelled.
          await session.authed(`/v1/payments/attempts/${attempt.id}/cancel`, { method: 'POST', body: {} }).catch(() => undefined);
          if (result === 'failed') setFailed(true);
          return;
        }
        await submitted();
        router.replace({ pathname: '/pay/status', params });
      } else if (method === 'card') router.push({ pathname: '/pay/card', params });
      else if (method === 'klarna' || method === 'affirm') router.push({ pathname: '/pay/provider', params: { ...params, method } });
      else {
        const token = await presentWalletPay(method);
        if (!token) {
          await session.authed(`/v1/payments/attempts/${attempt.id}/cancel`, { method: 'POST', body: {} }).catch(() => undefined);
          return;
        }
        await submitted();
        await session.authed(`/v1/payments/attempts/${attempt.id}/confirm`, { method: 'POST', body: { paymentToken: token } });
        router.replace({ pathname: '/pay/status', params });
      }
    } catch (e) {
      const code = e instanceof ApiError ? e.code : null;
      // NANO-16: an e-Transfer already marked sent for this order → its status (PAY-11); prepay switched off → today's
      // hand-off; a deposit paid meanwhile (another device, credit) → BKG-08.
      if (code === 'ETRANSFER_PENDING') return router.replace('/pay/etransfer/status');
      if (deposit && code === 'PREPAY_OFF') return router.replace('/book/fresha');
      if (deposit && code === 'conflict') {
        const status = await session.authed('/v1/prepay/status').then((r) => prepayStatusSchema.parse(r.body), () => null);
        if (status?.state === 'paid') return router.replace('/book/fresha');
      }
      if (code === 'conflict') methods.refetch();
      setFailed(true);
    } finally {
      setBusy(null);
    }
  }

  const digits = phone?.replace(/[^\d+]/g, '');
  const offline = online === false;
  // PAY-01 ctx=deposit: the cancellation policy line (Sample until the clinic's policy is published) sits above the button.
  const policySample = bookingPolicy.data ? bookingPolicy.data.data.sample : settings?.sample !== false;
  const policy = deposit ? (
    <View style={styles.secure} testID="pay-policy">
      {policySample ? <Badge tone="sample">{t('badge.sample')}</Badge> : null}
      <Text variant="caption" tone="inkMuted" style={styles.flex}>
        {t('pay.deposit.policy', { hours: settings?.freeChangeHours ?? 24 })}
      </Text>
    </View>
  ) : null;
  const etransferRow = etransfer ? (
    <ListRow
      key="etransfer"
      icon="paper-plane-tilt"
      title={t('pay.method.etransfer')}
      subtitle={t('pay.method.etransferSub')}
      disabled={offline || busy !== null}
      onPress={() => router.push({ pathname: '/pay/etransfer', params: { order: order.id } })}
    />
  ) : null;
  const anyAvailable = available.length > 0 || etransfer;
  return (
    <Screen
      topInset={false}
      footer={
        !anyAvailable ? (
          // PAY-01 none (NG-WP-other d): primary Call the clinic (or Ask the clinic without a phone), tertiary Try again.
          <>
            {digits ? (
              <Button size="lg" icon="phone" fullWidth onPress={() => Linking.openURL(`tel:${digits}`).catch(() => undefined)}>
                {t('pay.callClinic')}
              </Button>
            ) : (
              <Button size="lg" icon="chat-circle-text" fullWidth onPress={() => router.push('/support/ask')}>
                {t('sup.askClinic')}
              </Button>
            )}
            <Button variant="tertiary" icon="arrow-clockwise" fullWidth onPress={() => methods.refetch()}>
              {t('pay.tryAgain')}
            </Button>
          </>
        ) : rows.some((m) => m.available) ? (
          <>
            {policy}
            <Button size="lg" fullWidth loading={busy !== null && busy === selected} disabled={!selected || offline || busy !== null} onPress={() => go(selected)}>
              {t('pay.continue')}
            </Button>
          </>
        ) : (
          policy ?? undefined
        )
      }
    >
      <OrderSummary
        kind={deposit ? t('pay.deposit.kind') : order.kind === 'package' ? t('pkg.title') : t('gc.title')}
        amountCents={order.amountCents}
        caption={deposit ? t('pay.deposit.caption', { treatment: order.detail ?? order.title }) : orderCaption(order)}
      />
      {!anyAvailable ? (
        <>
          <Banner tone="warning" title={t('pay.noneTitle')}>
            {t('pay.noneBody')}
          </Banner>
        </>
      ) : (
        <>
          {wallet ? (
            <WalletPayButton
              type={wallet.method === 'apple_pay' ? 'apple' : 'google'}
              state={wallet.available && !offline ? 'available' : 'unavailable'}
              loading={busy === wallet.method}
              onPress={busy === null ? () => go(wallet.method) : undefined}
            />
          ) : null}
          {rows.length || etransferRow ? (
            <View style={styles.list} accessibilityRole="radiogroup" accessibilityLabel={wallet ? t('pay.orPayWith') : t('pay.payWith')}>
              <Text variant="overline" tone="inkMuted">
                {wallet ? t('pay.orPayWith') : t('pay.payWith')}
              </Text>
              {rows.flatMap((m) => [
                <PaymentMethodRow
                  key={m.method}
                  method={m.method}
                  label={t(`pay.method.${m.method}`)}
                  detail={detail(m)}
                  state={m.available ? 'available' : 'unavailable'}
                  selected={selected === m.method}
                  onPress={() => setChosen(m.method)}
                />,
                // Board order: card, then Interac e-Transfer, then Klarna / Affirm.
                m.method === 'card' ? etransferRow : null,
              ])}
              {rows.some((m) => m.method === 'card') ? null : etransferRow}
            </View>
          ) : null}
        </>
      )}
      {offline ? (
        <Banner tone="offline" title={t('offline.title')}>
          {t('offline.banner')}
        </Banner>
      ) : null}
      {failed ? (
        <Banner tone="danger" title={t('error.title')}>
          {t('error.body')}
        </Banner>
      ) : null}
      {/* PAY-01: the lock caption sits inside `sc-if hasMethods`; the none state has no caption. */}
      {anyAvailable ? (
        <View style={styles.secure}>
          <Icon name="lock" size={16} tone="inkMuted" />
          <Text variant="caption" tone="inkMuted" style={styles.flex}>
            {deposit ? t('pay.deposit.secure') : t('pay.secure')}
          </Text>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: { gap: space['2'] },
  secure: { flexDirection: 'row', gap: space['2'], alignItems: 'flex-start' },
});
