import { staffEtransferSchema, type StaffEtransfer } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useAuth } from '../../../auth/AuthProvider';
import { Banner, Button, Card, Dialog, Icon, Skeleton, Text, TextField, useToast } from '../../../components';
import { t } from '../../../i18n';
import { clinicDayTimeShort, clinicTime, moneyExact } from '../../../i18n/format';
import { useSettings } from '../../../settings/useSettings';
import { problemText, useStaffQuery } from '../../../staff/api';
import { centsOf, typeMoney } from '../../../staff/money';
import { StaffScreen } from '../../../staff/StaffScreen';

/** One BookingSummary row (label left, value right); `onPress` makes the value a link (tap to call). */
function Row({ label, value, onPress, a11y }: { label: string; value: string; onPress?: () => void; a11y?: string }) {
  const { fontScale } = useWindowDimensions();
  const stack = fontScale >= 1.5; // NF-95: scale the label column up to 150 %, then label above value
  return (
    <View style={[styles.row, stack && styles.rowStack]}>
      <Text variant="caption" tone="inkMuted" style={stack ? undefined : { width: 104 * Math.min(fontScale, 1.5) }}>
        {label}
      </Text>
      {onPress ? (
        <Text variant="body" tone="primary" accessibilityRole="link" accessibilityLabel={a11y} onPress={onPress} style={stack ? undefined : styles.value}>
          {value}
        </Text>
      ) : (
        <Text variant="body" style={stack ? undefined : styles.value}>
          {value}
        </Text>
      )}
    </View>
  );
}

const amountText = (n: number) => n.toFixed(2);

/**
 * `/staff/etransfers/[reference]` — STF-44 (pending / confirmed / notreceived / mismatch). The front desk checks the
 * clinic's bank, then records what arrived (D-QA-47). Less than the deposit is a mismatch and pays nothing (D-QA-48).
 * A closed request (not received, or the expiry job) can still be marked as received if the money arrives late (D-QA-88).
 * Every state shown is the one the server returned; nothing is assumed after a tap.
 */
export default function EtransferDetail() {
  const { reference } = useLocalSearchParams<{ reference: string }>();
  const { session } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const settings = useSettings().data?.data;
  const tz = settings?.clinic.timezone ?? 'America/Vancouver';
  const expireDays = settings?.settings.prepay?.etransfer.expireDays ?? 1;
  const detail = useStaffQuery(['etransfer', reference], `/v1/staff/etransfers/${reference}`, staffEtransferSchema, !!reference);
  const [busy, setBusy] = useState<'confirm' | 'notreceived' | null>(null);
  const [dialog, setDialog] = useState<'confirm' | 'notreceived' | null>(null);
  const [amount, setAmount] = useState<string | null>(null);
  const [amountError, setAmountError] = useState<string | null>(null);
  const e = detail.data;
  const name = e?.customer.name ?? e?.customer.phone ?? '';
  const first = e?.customer.name?.split(/\s+/)[0] ?? t('et.customer');

  async function act(kind: 'confirm' | 'notreceived') {
    if (!e) return;
    let body: { amountReceivedCAD: number } | undefined;
    if (kind === 'confirm') {
      const cents = centsOf(amount ?? amountText(e.amountReceivedCAD ?? e.amountCAD));
      if (!cents) {
        setAmountError(t('et.amountInvalid'));
        return;
      }
      body = { amountReceivedCAD: cents / 100 };
    }
    setBusy(kind);
    try {
      const res = await session.authed(`/v1/staff/etransfers/${e.reference}/${kind === 'confirm' ? 'confirm' : 'not-received'}`, { method: 'POST', ...(body ? { body } : {}) });
      queryClient.setQueryData(['staff', 'etransfer', reference], staffEtransferSchema.parse(res.body) satisfies StaffEtransfer);
      setDialog(null);
      setAmount(null);
    } catch (err) {
      // 409 (already confirmed / paid another way): say why and show what the server has now.
      setDialog(null);
      toast({ tone: 'danger', message: problemText(err) });
      await detail.refetch();
    } finally {
      setBusy(null);
      queryClient.invalidateQueries({ queryKey: ['staff', 'etransfers'] });
      queryClient.invalidateQueries({ queryKey: ['staff', 'summary'] });
      // NF-53: Staff home KPIs and the client's payments (STF-25 / STF-27) follow the change.
      for (const k of ['home', 'today', 'customer']) queryClient.invalidateQueries({ queryKey: ['staff', k] });
    }
  }

  const state = e?.state === 'awaiting' ? 'pending' : e?.state;
  const amountField = (
    <TextField
      label={t('et.amountReceived')}
      value={amount ?? (e ? amountText(e.amountReceivedCAD ?? e.amountCAD) : '')}
      onChangeText={(v) => {
        setAmount(typeMoney(v));
        setAmountError(null);
      }}
      error={amountError ?? undefined}
      keyboardType="decimal-pad"
    />
  );
  const footer = !e ? undefined : state === 'pending' || state === 'mismatch' ? (
    <>
      {state === 'pending' ? (
        <Button fullWidth icon="check" onPress={() => (setAmountError(null), setDialog('confirm'))}>
          {t('et.markReceived')}
        </Button>
      ) : (
        <Button fullWidth loading={busy === 'confirm'} onPress={() => act('confirm')}>
          {t('et.saveAmount')}
        </Button>
      )}
      <Button variant="secondary" fullWidth disabled={!!busy} onPress={() => setDialog('notreceived')}>
        {t('et.notReceived')}
      </Button>
    </>
  ) : (
    <>
      {state === 'notreceived' ? (
        <Button variant="secondary" fullWidth icon="check" onPress={() => (setAmountError(null), setDialog('confirm'))}>
          {t('et.markReceived')}
        </Button>
      ) : null}
      <Button variant={state === 'notreceived' ? 'tertiary' : 'secondary'} fullWidth onPress={() => (router.canGoBack() ? router.back() : router.replace('/staff/etransfers'))}>
        {t('et.back')}
      </Button>
    </>
  );
  // A short amount recorded on a closed request keeps it closed: say why nothing was paid.
  const short = state === 'mismatch' || (state === 'notreceived' && e!.amountReceivedCAD !== null && e!.amountReceivedCAD < e!.amountCAD);

  return (
    <StaffScreen title={e ? t('et.title', { name }) : t('stf.etransfers')} back={{ to: '/staff/etransfers', label: t('stf.etransfers') }} footer={footer} tabletFooter>
      {e ? (
        <>
          {state === 'pending' ? (
            <Card tone="tint">
              <View style={styles.look}>
                <Icon name="magnifying-glass" size={20} tone="onTint" />
                <Text variant="body" style={styles.flex}>
                  {t('et.lookFor', { amount: moneyExact(e.amountCAD), reference: e.reference })}
                </Text>
              </View>
            </Card>
          ) : state === 'confirmed' ? (
            <Banner
              tone="success"
              title={
                e.confirmedAt
                  ? e.confirmedBy
                    ? t('et.confirmedBy', { name: e.confirmedBy, time: clinicTime(e.confirmedAt, tz) })
                    : t('et.confirmedAt', { time: clinicTime(e.confirmedAt, tz) })
                  : t('et.confirmed')
              }
            >
              {t('et.notified', { name: first })}
            </Banner>
          ) : state === 'notreceived' ? (
            e.closedByExpiry ? (
              <Banner tone="warning" title={t('et.expired')}>
                {t('et.expiredBody', { count: expireDays, name: first })}
              </Banner>
            ) : e.status === 'expired' ? (
              // Dropped for another method, or another code on the order was confirmed.
              <Banner tone="warning" title={t('et.closedUnused')} />
            ) : (
              <Banner tone="warning" title={t('et.markedNotReceived')}>
                {t('et.askedAnother', { name: first })}
              </Banner>
            )
          ) : null}
          <Card>
            <Row label={t('et.row.customer')} value={e.customer.name ?? '—'} />
            {/* D-QA-39: staff see the full phone; tapping dials, like STF-24 Call. */}
            <Row label={t('et.row.phone')} value={e.customer.phone} a11y={t('et.call', { phone: e.customer.phone })} onPress={() => Linking.openURL(`tel:${e.customer.phoneE164}`)} />
            <Row label={t('et.row.amount')} value={moneyExact(e.amountCAD)} />
            <Row label={t('et.row.code')} value={e.reference} />
            <Row label={t('et.row.sent')} value={e.sentAt ? clinicDayTimeShort(e.sentAt, tz) : t('et.notSent')} />
            <Row label={t('et.row.for')} value={e.plan === 'full' ? (e.serviceLabel ? t('et.forFull', { service: e.serviceLabel }) : t('et.forNoneFull')) : e.serviceLabel ? t('et.for', { service: e.serviceLabel }) : t('et.forNone')} />
          </Card>
          {state === 'mismatch' ? amountField : null}
          {short ? <Banner tone="warning">{t(e.plan === 'full' ? 'et.shortFull' : 'et.short', { amount: moneyExact(e.amountCAD) })}</Banner> : null}
          <Dialog
            visible={dialog === 'confirm'}
            title={t('et.receiveTitle')}
            confirmLabel={t('et.markReceived')}
            cancelLabel={t('common.cancel')}
            loading={busy === 'confirm'}
            onConfirm={() => act('confirm')}
            onCancel={() => (setDialog(null), setAmount(null))}
          >
            <Text variant="body" tone="inkMuted">
              {t('et.receiveBody')}
            </Text>
            {amountField}
          </Dialog>
          <Dialog
            visible={dialog === 'notreceived'}
            title={t('et.notReceivedTitle')}
            confirmLabel={t('et.notReceived')}
            cancelLabel={t('common.cancel')}
            destructive
            loading={busy === 'notreceived'}
            onConfirm={() => act('notreceived')}
            onCancel={() => setDialog(null)}
          >
            {t('et.notReceivedBody', { name: first })}
          </Dialog>
        </>
      ) : detail.isError ? (
        <Banner tone="danger" title={t('error.title')} action={<Button variant="secondary" size="sm" onPress={() => detail.refetch()}>{t('error.retry')}</Button>}>
          {t('error.body')}
        </Banner>
      ) : (
        <Skeleton lines={6} media={false} />
      )}
    </StaffScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  look: { flexDirection: 'row', gap: space['3'], alignItems: 'flex-start' },
  row: { flexDirection: 'row', gap: space['3'], paddingVertical: space['1'], alignItems: 'baseline' },
  rowStack: { flexDirection: 'column', alignItems: 'flex-start', gap: 0 },
  value: { flex: 1 },
});
