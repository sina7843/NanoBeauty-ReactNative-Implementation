import { space } from '@nano/design-tokens';
import { Redirect, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ApiError } from '../../../api/client';
import { useAuth } from '../../../auth/AuthProvider';
import { SignInGate } from '../../../auth/SignInGate';
import { Badge, Banner, Button, Card, ListGroup, ListRow, Logo, Screen, Skeleton, Text, useToast } from '../../../components';
import { useTheme } from '../../../theme/ThemeProvider';
import { t } from '../../../i18n';
import { HeaderBack } from '../../../navigation/HeaderBack';
import { clinicDateTime, clinicDay, clinicDayTimeShort, receiptRef } from '../../../i18n/format';
import { useIsStackRoot } from '../../../navigation/headerOptions';
import { OLD_LINK_HREF } from '../../../navigation/routes';
import { centsExact, useReceipt } from '../../../payments/queries';
import { shareReceiptPdf } from '../../../payments/receiptPdf';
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
  const toast = useToast();
  const [sharing, setSharing] = useState(false);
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
  // NF-58: a provider refund that hasn't settled yet reads "Refund in progress", never "Refunded" (PAY-09 c05 is the settled state).
  const refundPending = r.refunds.some((f) => f.status === 'pending');
  const statusLabel = refundPending ? t('rcpt.refundInProgress') : r.status === 'paid' ? t('rcpt.paid') : r.status === 'refunded' ? t('rcpt.refunded') : t('rcpt.partial');
  // NANO-16 PAY-09 ctx=deposit: the deposit's ledger status (Unused / Applied Fri 18 Dec / Refunded).
  const dep = r.deposit;
  // NF-12 (D-QA-85): a deposit refunded by e-Transfer says how it went back.
  const etRefund = dep?.status === 'refunded' && r.method === 'etransfer';
  const depLabel = !dep
    ? ''
    : dep.status === 'applied'
      ? t('rcpt.deposit.applied', { date: dep.appliedAt ? clinicDay(dep.appliedAt, zone) : '' }).trim()
      : dep.status === 'refunded'
        ? refundPending
          ? t('rcpt.refundInProgress')
          : etRefund
            ? t('rcpt.deposit.refunded.et')
            : t('rcpt.deposit.refunded')
        : t('rcpt.deposit.unused');
  // D-QA-80 / NF-84: the registered business name when set, else the clinic name; the GST number when set.
  const businessName = clinic?.legalName || clinic?.name || 'Nano Beauty';
  const gst = clinic?.gstNumber ? t('rcpt.gstNumber', { number: clinic.gstNumber }) : null;
  const refundLabel = (s: string) => (s === 'succeeded' ? t('rcpt.refundDone') : s === 'failed' ? t('rcpt.refundFailed') : t('rcpt.refundPending'));
  const dateValue = dep ? clinicDayTimeShort(r.paidAt, zone) : clinicDateTime(r.paidAt, zone, true);
  // R5-PAY-1: "Share or save PDF" makes a real PDF of the rows on this screen and opens the share sheet.
  const sharePdf = async () => {
    if (sharing) return;
    setSharing(true);
    const ok = await shareReceiptPdf({
      title: `${t('rcpt.title')} ${receiptRef(r.reference)}`,
      clinic: businessName,
      address: clinic ? [clinic.address, gst].filter(Boolean).join(' · ') : null,
      status: dep ? `${statusLabel} · ${depLabel}` : statusLabel,
      groups: [
        [...r.lines.map((l) => ({ label: l.kind === 'fee' ? t('rcpt.fee') : l.label, value: centsExact(l.amountCents) })), { label: t('rcpt.gst'), value: centsExact(r.taxIncludedCents) }],
        [{ label: t('rcpt.total'), value: centsExact(r.totalCents), strong: true }],
        [
          ...(r.methodLabel ? [{ label: t('rcpt.method'), value: r.methodLabel }] : []),
          { label: t('rcpt.date'), value: dateValue },
          { label: t('rcpt.reference'), value: receiptRef(r.reference) },
          ...(dep ? [] : [{ label: t('rcpt.order'), value: r.orderReference }]),
        ],
        ...(r.refunds.length ? [r.refunds.map((f) => ({ label: t('rcpt.refund', { reference: f.reference }), value: `${centsExact(f.amountCents)} · ${refundLabel(f.status)}` }))] : []),
      ],
      // Sample tax lines stay labelled in the file too (D-QA-06).
      notes: r.sample ? [`${t('badge.sample')}: ${t('rcpt.taxSample')}`] : [],
    });
    setSharing(false);
    if (!ok) toast({ tone: 'danger', message: t('rcpt.pdfFailed') });
  };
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
      // PAY-09: "Share or save PDF" and "Something's wrong? Get help" in the plain footer, 4 apart (NG-WP-other e, R5-DS-2/3).
      footerVariant="plain"
      footer={
        <>
          <Button variant="secondary" icon="arrow-square-out" fullWidth loading={sharing} onPress={sharePdf}>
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
          <Badge tone={refundPending ? 'info' : r.status === 'paid' ? 'success' : r.status === 'refunded' ? 'neutral' : 'info'} icon={r.status === 'paid' && !refundPending ? 'check' : undefined}>
            {statusLabel}
          </Badge>
        </View>
        {clinic ? (
          <Text variant="caption" tone="inkMuted">
            {`${businessName} · ${clinic.address}`}
          </Text>
        ) : null}
        {gst ? (
          <Text variant="caption" tone="inkMuted">
            {gst}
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
        {row(t('rcpt.date'), dateValue)}
        {row(t('rcpt.reference'), receiptRef(r.reference))}
        {/* WP-21: the order reference is the one Receipts and history shows, so both screens match. */}
        {dep ? null : row(t('rcpt.order'), r.orderReference)}
        {dep ? (
          <>
            <View style={styles.line} accessible accessibilityLabel={`${t('rcpt.status')}, ${depLabel}`}>
              <Text variant="body" tone="inkMuted" style={styles.flex}>
                {t('rcpt.status')}
              </Text>
              <Badge tone={dep.status === 'applied' ? 'success' : dep.status === 'refunded' ? (refundPending ? 'info' : 'neutral') : 'primary'} icon={dep.status === 'applied' ? 'check' : dep.status === 'refunded' ? 'arrow-clockwise' : 'wallet'}>
                {depLabel}
              </Badge>
            </View>
            {etRefund ? (
              <Text variant="caption" tone="inkMuted" style={styles.end}>
                {t('rcpt.deposit.refunded.etNote')}
              </Text>
            ) : null}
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
  divider: { height: 1, marginVertical: space['1'] },
  flex: { flex: 1 },
  end: { textAlign: 'right' },
  inline: { flexDirection: 'row', alignItems: 'center', gap: space['2'] },
});
