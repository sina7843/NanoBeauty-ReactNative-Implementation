import { attemptSchema, prepayStatusSchema, type Attempt, type MethodOption, type PaymentMethod } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { useQuery } from '@tanstack/react-query';
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Linking, Platform, StyleSheet, View } from 'react-native';
import { ApiError } from '../../api/client';
import { useAuth } from '../../auth/AuthProvider';
import { SignInGate } from '../../auth/SignInGate';
import { Badge, Banner, Button, Icon, ListRow, OrderSummary, PaymentMethodRow, Screen, Skeleton, Text, WalletPayButton } from '../../components';
import { newIdempotencyKey } from '../../booking/visits';
import { t } from '../../i18n';
import { HeaderBack } from '../../navigation/HeaderBack';
import { analytics } from '../../lib/analytics';
import { useIsStackRoot } from '../../navigation/headerOptions';
import { useIsOnline } from '../../lib/network';
import { savePendingPayment } from '../../payments/pendingPayment';
import { presentWalletPay } from '../../payments/provider';
import { payWithCardSheet, payWithPlatform, platformPaySupported } from '../../payments/stripe';
import { orderCaption, orderKindLabel, useMethods } from '../../payments/queries';
import { useSettings } from '../../settings/useSettings';

/**
 * `/pay/method?order=` — PAY-01 (package, gift, and NANO-17 prepayments by `order.plan`: deposit, full, financed; none).
 * Methods come from settings AND the provider (PAY 12–14); the API lists them per plan and prices each one
 * (`amountCents`, the Klarna / Affirm processing fee included), so the total here follows the selected method.
 * Orders for a prepayment are created on PAY-12 (`/pay/choose`).
 */
export default function PayMethod() {
  const { order } = useLocalSearchParams<{ order?: string }>();
  const router = useRouter();
  // N-PAY-1: PAY-01 opens the payment modal, where iOS draws no back button; the board's is "Review".
  const root = useIsStackRoot();
  return (
    <>
      <Stack.Screen
        options={{
          title: t('pay.title'),
          ...(root ? { headerLeft: () => <HeaderBack label={t('gift.review')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/wallet'))} /> } : {}),
        }}
      />
      <SignInGate>
        <Choose orderId={order} />
      </SignInGate>
    </>
  );
}

function Choose({ orderId }: { orderId: string | undefined }) {
  // NF-21: "Not sure yet" rides along to PAY-10 so its "Choose another way to pay" returns to the same PAY-12.
  const { notsure } = useLocalSearchParams<{ notsure?: string }>();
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
  // NANO-17: a `deposit` order is a prepayment; `plan` says which (absent = the NANO-16 deposit).
  const prepaid = order.kind === 'deposit';
  const plan = prepaid ? (order.plan ?? 'deposit') : null;
  const financed = plan === 'financed';
  // What the selected method charges (Klarna / Affirm fee included); a financed order's header is what is charged.
  const amountFor = (m: PaymentMethod | null) => methods.data!.methods.find((o) => o.method === m)?.amountCents ?? (financed ? order.chargedCents : undefined) ?? order.amountCents;
  // WP-18: Apple Pay only on iOS, Google Pay only on Android; both show as the wallet button, not a radio row.
  const walletHidden = !!stripeKey && platformPay.data !== true;
  const list = methods.data.methods.filter(
    (m): m is MethodOption & { method: PaymentMethod } =>
      m.method !== 'etransfer' &&
      !(m.method === 'apple_pay' && (Platform.OS !== 'ios' || walletHidden)) &&
      !(m.method === 'google_pay' && (Platform.OS !== 'android' || walletHidden)),
  );
  // NANO-16 PAY-01: Interac e-Transfer (manual, D-QA-47) is a ListRow in the same list (PaymentMethodRow has no
  // e-Transfer kind); it opens PAY-10 instead of being selected. Only a prepayment order can list it.
  const etransfer = prepaid && methods.data.methods.some((m) => m.method === 'etransfer' && m.available);
  const wallet = list.find((m) => m.method === 'apple_pay' || m.method === 'google_pay');
  const rows = list.filter((m) => m !== wallet);
  const available = list.filter((m) => m.available);
  const selected = chosen ?? rows.find((m) => m.available)?.method ?? null;
  // NF-08 (PAY-01 c02): the board's Klarna / Affirm details are the app's copy; a package keeps none (deviation row 148).
  const detail = (m: MethodOption & { method: PaymentMethod }) =>
    m.method === 'card'
      ? t('pay.method.cardSub')
      : (m.method === 'klarna' || m.method === 'affirm') && order.kind !== 'package'
        ? t(m.method === 'klarna' ? 'pay.method.klarnaSub' : 'pay.method.affirmSub')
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
        const result = method === 'card' ? await payWithCardSheet(stripeKey, attempt.clientSecret) : await payWithPlatform(stripeKey, attempt.clientSecret, amountFor(method));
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
      if (prepaid && code === 'PREPAY_OFF') return router.replace('/book/fresha');
      if (prepaid && code === 'conflict') {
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
  // PAY-01 ctx deposit / full / financed: the no-fees line (shield-check, no Sample badge) sits above the button.
  const policy = prepaid ? (
    <View style={styles.secure} testID="pay-policy">
      <Icon name="shield-check" size={16} tone="success" />
      <Text variant="caption" tone="inkMuted" style={styles.flex}>
        {t('pay.deposit.policy')}
      </Text>
    </View>
  ) : null;
  const etransferRow = etransfer ? (
    <ListRow
      key="etransfer"
      icon="paper-plane-tilt"
      title={t('pay.method.etransfer')}
      subtitle={t('pay.method.etransferSub', { count: settings?.prepay?.etransfer.expireDays ?? 1 })}
      disabled={offline || busy !== null}
      onPress={() => router.push({ pathname: '/pay/etransfer', params: { order: order.id, ...(notsure === '1' ? { notsure: '1' } : {}) } })}
    />
  ) : null;
  const anyAvailable = available.length > 0 || etransfer;
  const heading = financed ? t('pay.financed.choose') : wallet ? t('pay.orPayWith') : t('pay.payWith');
  return (
    <Screen
      topInset={false}
      footer={
        !anyAvailable ? (
          // PAY-01 none (NG-WP-other d): primary Call the clinic (or Ask the clinic without a phone), tertiary Try again,
          // stacked 4 apart (R5-DS-3).
          <View style={styles.stack}>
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
          </View>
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
        kind={orderKindLabel(order)}
        amountCents={amountFor(financed ? null : selected)}
        caption={orderCaption(order)}
      />
      {/* Board annotation (Sample tone): this context exists only when card deposits are on. Gone with the sample values. */}
      {plan === 'deposit' && settings?.sample !== false ? (
        <View style={styles.badge}>
          <Badge tone="sample">{t('pay.deposit.badge')}</Badge>
        </View>
      ) : null}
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
            <View style={styles.list} accessibilityRole="radiogroup" accessibilityLabel={heading}>
              <Text variant="overline" tone="inkMuted">
                {heading}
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
            {financed ? t('pay.financed.secure') : plan === 'deposit' ? t('pay.deposit.secure') : t('pay.secure')}
          </Text>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: { gap: space['2'] },
  stack: { gap: space['1'] },
  secure: { flexDirection: 'row', gap: space['2'], alignItems: 'flex-start' },
  badge: { alignSelf: 'flex-start' },
});
