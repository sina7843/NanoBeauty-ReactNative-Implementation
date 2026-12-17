import { etransferStartSchema, prepayStatusSchema, type EtransferStart } from '@nano/contracts';
import { radius, space } from '@nano/design-tokens';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as Clipboard from 'expo-clipboard';
import { Redirect, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ApiError } from '../../../api/client';
import { useAuth } from '../../../auth/AuthProvider';
import { SignInGate } from '../../../auth/SignInGate';
import { Badge, Banner, Button, Card, Icon, IconButton, Screen, Skeleton, Text, useToast } from '../../../components';
import { t } from '../../../i18n';
import { moneyExact } from '../../../i18n/format';
import { useIsOnline } from '../../../lib/network';
import { PREPAY_STATUS_KEY, payDepositHref, usePrepay } from '../../../payments/prepay';
import { useSettings } from '../../../settings/useSettings';
import { useTheme } from '../../../theme/ThemeProvider';

/**
 * `/pay/etransfer?order=` — PAY-10 "Pay by e-Transfer" (NANO-16, D-QA-47). With `order` (from PAY-01) it asks
 * POST /v1/prepay/orders/:order/etransfer (idempotent: the same code every time); without it ("View e-Transfer
 * details" on PAY-11) it shows the open e-Transfer from GET /v1/prepay/status. Amount, email and code always come
 * from the API. "I've sent it" only tells the clinic to look; it is never payment.
 */
export default function PayEtransfer() {
  const { order } = useLocalSearchParams<{ order?: string }>();
  return (
    <>
      <Stack.Screen options={{ title: t('pay.et.title') }} />
      <SignInGate>{order ? <FromOrder orderId={order} /> : <FromStatus />}</SignInGate>
    </>
  );
}

function FromOrder({ orderId }: { orderId: string }) {
  const router = useRouter();
  const { session } = useAuth();
  const start = useQuery({
    queryKey: ['prepay', 'etransfer', orderId],
    queryFn: async () => etransferStartSchema.parse((await session.authed(`/v1/prepay/orders/${orderId}/etransfer`, { method: 'POST', body: {} })).body),
    retry: false,
    staleTime: Infinity,
  });
  const code = start.error instanceof ApiError ? start.error.code : null;
  // Prepay switched off → today's hand-off; already paid (409 conflict) → BKG-08 with the paid banner.
  const away = code === 'PREPAY_OFF' || code === 'conflict' ? '/book/fresha' : null;
  useEffect(() => {
    if (away) router.replace(away);
  }, [away, router]);
  if (start.data) return <Details info={start.data} />;
  if (code === 'ETRANSFER_OFF') return <Problem title={t('pay.et.off')} />;
  if (start.isError && !away) return <Problem title={t('error.title')} body={t('error.body')} retry={() => start.refetch()} />;
  return <Loading />;
}

function FromStatus() {
  const { status } = usePrepay();
  const et = status.data?.etransfer;
  if (status.isError) return <Problem title={t('error.title')} body={t('error.body')} retry={() => status.refetch()} />;
  if (!status.data) return <Loading />;
  // Only an open code (not sent yet, or sent and waiting) has details to show; anything else is PAY-11's to explain.
  if (!et || (et.status !== 'awaiting' && et.status !== 'sent')) return <Redirect href="/pay/etransfer/status" />;
  // NF-61: a code already marked sent is shown read-only; "I've sent it" isn't offered twice (deviation "PAY-11 back").
  return <Details info={{ reference: et.reference, amountCAD: et.amountCAD, email: et.email, autodeposit: true, plan: et.plan }} readOnly={et.status === 'sent'} />;
}

function Loading() {
  return (
    <Screen topInset={false}>
      <Skeleton lines={4} media={false} />
    </Screen>
  );
}

/** Any way out of PAY-10 that isn't "I've sent it": PAY-12, the same one (`notsure` kept) when it's in the stack (NF-21). */
function useChooseAnother() {
  const router = useRouter();
  const { notsure } = useLocalSearchParams<{ notsure?: string }>();
  return () => router.dismissTo(notsure === '1' ? { pathname: '/pay/choose', params: { notsure: '1' } } : payDepositHref());
}

function Problem({ title, body, retry }: { title: string; body?: string; retry?: () => void }) {
  const other = useChooseAnother();
  return (
    <Screen
      topInset={false}
      footer={
        <Button variant="tertiary" fullWidth onPress={other}>
          {t('pay.et.other')}
        </Button>
      }
    >
      <Banner
        tone={retry ? 'danger' : 'warning'}
        title={title}
        action={
          retry ? (
            <Button variant="secondary" size="sm" onPress={retry}>
              {t('error.retry')}
            </Button>
          ) : undefined
        }
      >
        {body}
      </Banner>
    </Screen>
  );
}

function Details({ info, readOnly = false }: { info: EtransferStart; readOnly?: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const online = useIsOnline();
  const queryClient = useQueryClient();
  const { session } = useAuth();
  const { colors } = useTheme();
  const { sample } = usePrepay();
  const expireDays = useSettings().data?.data.settings.prepay?.etransfer.expireDays ?? 1;
  const other = useChooseAnother();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<'closed' | 'failed' | null>(null);
  // S2: the two-button footer is taller than the tab bar the toast clears by default; keep "I've sent it" visible.
  const [footerHeight, setFooterHeight] = useState(0);
  const amount = moneyExact(info.amountCAD);

  const copy = async (value: string) => {
    await Clipboard.setStringAsync(value).catch(() => false);
    // The toast announces itself to screen readers (ToastProvider). Footer bar = its content + 12 dp padding top and bottom.
    toast({ tone: 'success', message: t('pay.et.copied'), ...(footerHeight ? { bottomOffset: footerHeight + space['3'] * 2 } : {}) });
  };

  async function sent() {
    setBusy(true);
    setProblem(null);
    try {
      const res = await session.authed(`/v1/prepay/etransfer/${info.reference}/sent`, { method: 'POST', body: {} });
      queryClient.setQueryData(PREPAY_STATUS_KEY, prepayStatusSchema.parse(res.body));
      router.replace('/pay/etransfer/status');
    } catch (e) {
      // 409: the code was closed (not received / expired) → pay another way. Anything else: nothing changed, retry.
      setProblem(e instanceof ApiError && e.code === 'conflict' ? 'closed' : 'failed');
      void queryClient.invalidateQueries({ queryKey: PREPAY_STATUS_KEY });
    } finally {
      setBusy(false);
    }
  }

  const steps = [t('pay.et.step1'), t('pay.et.step2', { amount }), t('pay.et.step3')];
  return (
    <Screen
      topInset={false}
      footer={
        <View testID="et-actions" style={styles.actions} onLayout={(e) => setFooterHeight(e.nativeEvent.layout.height)}>
          {readOnly ? (
            <Button size="lg" fullWidth onPress={() => router.dismissTo('/pay/etransfer/status')}>
              {t('bkg.prepay.seeStatus')}
            </Button>
          ) : (
            <>
              <Button size="lg" fullWidth loading={busy} disabled={online === false || problem === 'closed'} onPress={sent}>
                {t('pay.et.sent')}
              </Button>
              <Button variant="tertiary" fullWidth onPress={other}>
                {t('pay.et.other')}
              </Button>
            </>
          )}
        </View>
      }
    >
      <View style={styles.amount}>
        <Text variant="overline" tone="inkMuted">
          {t(info.plan === 'full' ? 'pay.full.kind' : 'pay.deposit.kind')}
        </Text>
        <Text variant="displayMd" accessibilityRole="header">
          {amount}
        </Text>
      </View>
      {problem === 'closed' ? <Banner tone="warning" title={t('pay.et.closed')} /> : null}
      {problem === 'failed' ? (
        <Banner tone="danger" title={t('error.title')}>
          {t('error.body')}
        </Banner>
      ) : null}
      <Card>
        <View style={styles.card}>
          <View style={styles.field}>
            <View style={styles.label}>
              <Text variant="caption" tone="inkMuted">
                {t('pay.et.sendTo')}
              </Text>
              {sample ? <Badge tone="sample">{t('pay.et.sample')}</Badge> : null}
            </View>
            <View style={styles.value}>
              <Text variant="body" strong style={styles.flex} selectable>
                {info.email}
              </Text>
              <IconButton icon="copy" label={t('pay.et.copyEmail')} variant="tonal" onPress={() => copy(info.email)} />
            </View>
          </View>
          <View style={[styles.rule, { backgroundColor: colors.line }]} />
          <View style={styles.field}>
            <Text variant="caption" tone="inkMuted">
              {t('pay.et.message')}
            </Text>
            <View style={styles.value}>
              <Text variant="headline" style={[styles.flex, styles.code]} selectable>
                {info.reference}
              </Text>
              <IconButton icon="copy" label={t('pay.et.copyCode')} variant="tonal" onPress={() => copy(info.reference)} />
            </View>
            <Text variant="caption" tone="inkMuted">
              {t('pay.et.codeHint')}
            </Text>
          </View>
          {/* autodeposit=off (security question / answer) needs data the API doesn't send yet: the line is left out. */}
          {info.autodeposit ? (
            <>
              <View style={[styles.rule, { backgroundColor: colors.line }]} />
              <View style={styles.label}>
                <Icon name="check-circle" size={16} tone="inkMuted" />
                <Text variant="caption" tone="inkMuted" style={styles.flex}>
                  {t('pay.et.autodeposit')}
                </Text>
              </View>
            </>
          ) : null}
        </View>
      </Card>
      <View style={styles.steps}>
        <Text variant="overline" tone="inkMuted" accessibilityRole="header">
          {t('pay.et.howTo')}
        </Text>
        {steps.map((step, i) => (
          <View key={step} style={styles.step} accessible accessibilityLabel={`${i + 1}. ${step}`}>
            <View style={[styles.num, { backgroundColor: colors.surfaceTint }]}>
              <Text variant="label" tone="onTint">
                {String(i + 1)}
              </Text>
            </View>
            <Text variant="body" style={styles.flex}>
              {step}
            </Text>
          </View>
        ))}
      </View>
      {/* D-QA-63: autodeposit is on and the bank is checked once a day, so the request lives `expireDays` days. */}
      <Text variant="caption" tone="inkMuted">
        {t('pay.et.expiry', { count: expireDays })}
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { gap: space['1'] },
  amount: { gap: space['1'] },
  card: { gap: space['3'] },
  field: { gap: 2 },
  label: { flexDirection: 'row', alignItems: 'center', gap: space['2'] },
  value: { flexDirection: 'row', alignItems: 'center', gap: space['2'] },
  code: { letterSpacing: 1 },
  rule: { height: 1 },
  steps: { gap: space['2'] },
  step: { flexDirection: 'row', alignItems: 'center', gap: space['3'] },
  num: { width: 28, height: 28, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
});
