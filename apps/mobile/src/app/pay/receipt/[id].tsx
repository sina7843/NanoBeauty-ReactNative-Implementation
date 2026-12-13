import { space } from '@nano/design-tokens';
import { Redirect, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Share, StyleSheet, View } from 'react-native';
import { ApiError } from '../../../api/client';
import { useAuth } from '../../../auth/AuthProvider';
import { SignInGate } from '../../../auth/SignInGate';
import { Badge, Banner, Button, Card, ListGroup, ListRow, Logo, Screen, Skeleton, Text } from '../../../components';
import { useTheme } from '../../../theme/ThemeProvider';
import { t } from '../../../i18n';
import { HeaderBack } from '../../../navigation/HeaderBack';
import { clinicDateTime, clinicDay, clinicDayTimeShort, receiptRef } from '../../../i18n/format';
import { useIsStackRoot } from '../../../navigation/headerOptions';
import { OLD_LINK_HREF } from '../../../navigation/routes';
import { centsExact, useReceipt } from '../../../payments/queries';
import { useSettings } from '../../../settings/useSettings';

/** `/pay/receipt/[id]` — PAY-09 (PAY 08, PAY 09): itemised, method, reference, and every refund with its status. */
export default function ReceiptScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  // N-PAY-1: opened from the Wallet, PAY-09 is the payment modal's first screen (no iOS back); its back is "Wallet".
  const root = useIsStackRoot();
  const { status } = useAuth();
  return (
    <>
      <Stack.Screen
        options={{
          title: t('rcpt.title'),
          ...(root ? { headerLeft: () => <HeaderBack label={t('wal.title')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/wallet'))} /> } : {}),
        }}
      />
      {status === 'signedIn' ? (
        <Receipt orderId={id} />
      ) : (
        <Screen topInset={false}>
          <SignInGate>{null}</SignInGate>
        </Screen>
      )}
    </>
  );
}

function Receipt({ orderId }: { orderId: string | undefined }) {
  const router = useRouter();
  const receipt = useReceipt(orderId);
  const clinic = useSettings().data?.data.clinic;
  const zone = clinic?.timezone ?? 'America/Vancouver';
  if (receipt.error instanceof ApiError && receipt.error.code === 'not_found') return <Redirect href={OLD_LINK_HREF} />;
  if (!receipt.data) {
    return (
      <Screen topInset={false}>
        {receipt.isError ? (
          <Banner tone="danger" title={t('error.title')} action={<Button variant="secondary" size="sm" onPress={() => receipt.refetch()}>{t('error.retry')}</Button>}>
            {t('error.body')}
          </Banner>
        ) : (
          <Skeleton lines={5} media={false} />
        )}
      </Screen>
    );
  }
  const r = receipt.data;
  const statusLabel = r.status === 'paid' ? t('rcpt.paid') : r.status === 'refunded' ? t('rcpt.refunded') : t('rcpt.partial');
  // NANO-16 PAY-09 ctx=deposit: the deposit's ledger status (Unused / Applied Fri 18 Dec / Refunded).
  const dep = r.deposit;
  const depLabel = !dep
    ? ''
    : dep.status === 'applied'
      ? t('rcpt.deposit.applied', { date: dep.appliedAt ? clinicDay(dep.appliedAt, zone) : '' }).trim()
      : dep.status === 'refunded'
        ? t('rcpt.deposit.refunded')
        : t('rcpt.deposit.unused');
  const refundLabel = (s: string) => (s === 'succeeded' ? t('rcpt.refundDone') : s === 'failed' ? t('rcpt.refundFailed') : t('rcpt.refundPending'));
  const text = [
    clinic?.name ?? 'Nano Beauty',
    ...r.lines.map((l) => `${l.label}  ${centsExact(l.amountCents)}`),
    `${t('rcpt.gst')} ${centsExact(r.taxIncludedCents)}`,
    `${t('rcpt.total')} ${centsExact(r.totalCents)}`,
    `${t('rcpt.reference')} ${receiptRef(r.reference)}`,
    `${t('rcpt.order')} ${r.orderReference}`,
  ].join('\n');
  const row = (label: string, value: string, strong?: boolean) => (
    <View key={label} style={styles.line} accessible accessibilityLabel={`${label}, ${value}`}>
      <Text variant={strong ? 'headline' : 'body'} tone={strong ? 'ink' : 'inkMuted'} style={styles.flex}>
        {label}
      </Text>
      <Text variant={strong ? 'amount' : 'body'}>{value}</Text>
    </View>
  );
  return (
    <Screen
      topInset={false}
      // PAY-09: "Share or save PDF" and "Something's wrong? Get help" sit in the fixed footer (NG-WP-other e).
      footer={
        <>
          <Button variant="secondary" icon="arrow-square-out" fullWidth onPress={() => Share.share({ message: text }).catch(() => undefined)}>
            {t('rcpt.share')}
          </Button>
          <Button variant="tertiary" fullWidth onPress={() => router.push({ pathname: '/support/contact', params: { reference: r.reference, topic: t('pay.topic') } })}>
            {t('rcpt.wrong')}
          </Button>
        </>
      }
    >
      <Card>
        <View style={styles.head}>
          <Logo height={26} />
          <Badge tone={r.status === 'paid' ? 'success' : r.status === 'refunded' ? 'neutral' : 'info'} icon={r.status === 'paid' ? 'check' : undefined}>
            {statusLabel}
          </Badge>
        </View>
        {clinic ? (
          <Text variant="caption" tone="inkMuted">
            {`${clinic.name} · ${clinic.address}`}
          </Text>
        ) : null}
        <Divider />
        {/* PAY-09 ctx=financed: the price rows, then "Processing fee" on its own row so the receipt adds up (D-QA-60). */}
        {r.lines.map((l) => row(l.kind === 'fee' ? t('rcpt.fee') : l.label, centsExact(l.amountCents)))}
        {row(t('rcpt.gst'), centsExact(r.taxIncludedCents))}
        <Divider />
        {row(t('rcpt.total'), centsExact(r.totalCents), true)}
        <Divider />
        {r.methodLabel ? row(t('rcpt.method'), r.methodLabel) : null}
        {/* PAY-09 ctx=deposit: "Thu 10 Dec, 2:14 pm", the reference and the deposit's status; no order row. */}
        {row(t('rcpt.date'), dep ? clinicDayTimeShort(r.paidAt, zone) : clinicDateTime(r.paidAt, zone, true))}
        {row(t('rcpt.reference'), receiptRef(r.reference))}
        {/* WP-21: the order reference is the one Receipts and history shows, so both screens match. */}
        {dep ? null : row(t('rcpt.order'), r.orderReference)}
        {dep ? (
          <>
            <View style={styles.line} accessible accessibilityLabel={`${t('rcpt.status')}, ${depLabel}`}>
              <Text variant="body" tone="inkMuted" style={styles.flex}>
                {t('rcpt.status')}
              </Text>
              <Badge tone={dep.status === 'applied' ? 'success' : dep.status === 'refunded' ? 'neutral' : 'primary'} icon={dep.status === 'applied' ? 'check' : dep.status === 'refunded' ? 'arrow-clockwise' : 'wallet'}>
                {depLabel}
              </Badge>
            </View>
            {dep.status === 'unused' ? (
              <Text variant="caption" tone="inkMuted" style={styles.end}>
                {r.plan && r.plan !== 'deposit' && r.valueCents ? t('rcpt.comesOff', { amount: centsExact(r.valueCents) }) : t('rcpt.deposit.note')}
              </Text>
            ) : null}
          </>
        ) : null}
      </Card>
      {r.refunds.length ? (
        <ListGroup>
          {r.refunds.map((f) => (
            <ListRow key={f.reference} title={t('rcpt.refund', { reference: f.reference })} subtitle={refundLabel(f.status)} value={centsExact(f.amountCents)} chevron={false} />
          ))}
        </ListGroup>
      ) : null}
      {r.sample ? (
        <View style={styles.inline}>
          <Badge tone="sample">{t('badge.sample')}</Badge>
          <Text variant="caption" tone="inkMuted" style={styles.flex}>
            {t('rcpt.taxSample')}
          </Text>
        </View>
      ) : null}
    </Screen>
  );
}

function Divider() {
  const { colors } = useTheme();
  return <View style={[styles.divider, { backgroundColor: colors.line }]} />;
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  line: { flexDirection: 'row', alignItems: 'baseline', gap: space['3'], paddingVertical: space['1'] },
  divider: { height: StyleSheet.hairlineWidth, marginVertical: space['1'] },
  flex: { flex: 1 },
  end: { textAlign: 'right' },
  inline: { flexDirection: 'row', alignItems: 'center', gap: space['2'] },
});
