import { depositRefundResultSchema, type CustomerProfile, type DepositInstrument } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ApiError } from '../api/client';
import { useAuth } from '../auth/AuthProvider';
import { newIdempotencyKey } from '../booking/visits';
import { Badge, Button, Dialog, ListGroup, ListRow, Text, TextField, useToast } from '../components';
import { t } from '../i18n';
import { clinicDay, moneyExact } from '../i18n/format';
import { depositTitle } from '../payments/InstrumentView';
import { problemText } from './api';

/**
 * STF-27 "Deposits" (NANO-16): "$50.00 · 12D HIFU / Booking deposit · paid Thu 10 Dec / Unused" with "Apply to
 * today's visit" (→ STF-25 kind=deposit), and "$50.00 · e-Transfer / NB-7K4Q · Waiting for the clinic" (→ STF-44).
 * The server sends each list only to roles that act on it (null otherwise), so the section follows the role.
 * Addition (D-QA-53): "Refund deposit" for Owner and Front desk, a confirm dialog with a note (required for e-Transfer).
 */
const planLabel = (d: DepositInstrument) => depositTitle(d.plan);

export function DepositsSection({ profile, tz, onChanged }: { profile: CustomerProfile; tz: string; onChanged: () => void }) {
  const { me, session } = useAuth();
  const toast = useToast();
  const can = (p: string) => !!me?.permissions.includes(p as never);
  const [refunding, setRefunding] = useState<DepositInstrument | null>(null);
  const [note, setNote] = useState('');
  const [noteError, setNoteError] = useState<string>();
  const [key, setKey] = useState(newIdempotencyKey);
  const [busy, setBusy] = useState(false);
  const deposits = profile.deposits ?? [];
  const pending = profile.pendingEtransfers ?? [];
  if (!deposits.length && !pending.length) return null;

  function openRefund(d: DepositInstrument) {
    setRefunding(d);
    setNote(d.method === 'etransfer' ? t('sdep.refundNoteEt') : '');
    setNoteError(undefined);
    setKey(newIdempotencyKey());
  }

  async function refund() {
    if (!refunding) return;
    const text = note.trim();
    if (refunding.method === 'etransfer' && text.length < 3) {
      setNoteError(t('sdep.refundNoteRequired'));
      return;
    }
    setBusy(true);
    try {
      const r = depositRefundResultSchema.parse(
        (await session.authed(`/v1/staff/deposits/${refunding.id}/refund`, { method: 'POST', body: { idempotencyKey: key, ...(text.length >= 3 ? { note: text } : {}) } })).body,
      );
      // S4: close the dialog first so the toast is never drawn under its scrim. Only what the server reports: a
      // provider refund still pending or failed is said as such; recorded, to credit or succeeded is "Deposit refunded"
      // ("Payment refunded" for a payment in full or over time, NF-93).
      const paid = !!refunding.plan && refunding.plan !== 'deposit';
      setRefunding(null);
      if (r.refund === 'provider_failed') toast({ tone: 'danger', message: t(paid ? 'sdep.refundFailedPaid' : 'sdep.refundFailed') });
      else if (r.refund === 'provider_pending') toast({ tone: 'info', message: t('sdep.refundPending') });
      else toast({ tone: 'success', message: r.amountCAD !== undefined ? t('sdep.refundedAmount', { amount: moneyExact(r.amountCAD) }) : t(paid ? 'sdep.refundedPaid' : 'sdep.refunded') });
      onChanged();
    } catch (e) {
      if (e instanceof ApiError && e.code === 'validation_failed') setNoteError(e.info.serverMessage ?? t('sdep.refundNoteRequired'));
      else {
        toast({ tone: 'danger', message: e instanceof ApiError && e.code === 'conflict' ? (e.info.serverMessage ?? t('sdep.gone')) : problemText(e) });
        setRefunding(null);
        onChanged();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <ListGroup header={t('sdep.section')}>
        {deposits.map((d) => (
          <View key={d.id} style={styles.deposit}>
            <View style={styles.head}>
              <View style={styles.flex}>
                <Text variant="body" strong>
                  {t('sdep.row', { amount: moneyExact(d.amountCAD), treatment: d.serviceLabel ?? '' }).replace(/ · $/, '')}
                </Text>
                <Text variant="caption" tone="inkMuted">
                  {t('sdep.rowSub', { label: planLabel(d), date: clinicDay(d.paidAt, tz) })}
                </Text>
              </View>
              <Badge tone="primary" icon="wallet">
                {t('sdep.unused')}
              </Badge>
            </View>
            {can('prepay.deposit.apply') ? (
              <Button
                variant="secondary"
                icon="hand-coins"
                fullWidth
                onPress={() => router.push({ pathname: '/staff/redeem', params: { kind: 'deposit', customer: profile.id, deposit: d.id } })}
              >
                {t('sdep.apply')}
              </Button>
            ) : null}
            {can('prepay.deposit.refund') ? (
              <Button variant="tertiary" size="sm" fullWidth onPress={() => openRefund(d)}>
                {d.plan && d.plan !== 'deposit' ? t('sdep.refundPaid') : t('sdep.refund')}
              </Button>
            ) : null}
          </View>
        ))}
        {pending.map((e) => (
          <ListRow
            key={e.reference}
            title={t('sdep.etRow', { amount: moneyExact(e.amountCAD) })}
            subtitle={t('sdep.etSub', { reference: e.reference })}
            onPress={() => router.push(`/staff/etransfers/${e.reference}` as Href)}
          />
        ))}
      </ListGroup>
      <Dialog
        visible={!!refunding}
        // A full refund returns everything charged, the Klarna / Affirm processing fee included (D-QA-60, D-QA-62).
        title={t(refunding?.plan && refunding.plan !== 'deposit' ? 'sdep.refundTitlePaid' : 'sdep.refundTitle', { amount: refunding ? moneyExact(refunding.chargedCAD ?? refunding.amountCAD) : '' })}
        confirmLabel={t('sdep.refundConfirm')}
        cancelLabel={t('common.cancel')}
        destructive
        loading={busy}
        onConfirm={refund}
        onCancel={() => setRefunding(null)}
      >
        <Text variant="body" tone="inkMuted">
          {refunding?.method === 'etransfer'
            ? t('sdep.refundEt')
            : refunding?.method === 'credit'
              ? t('sdep.refundCredit')
              : t('sdep.refundProvider', { method: refunding?.methodLabel ?? '' })}
        </Text>
        <TextField label={t('sdep.refundNote')} value={note} onChangeText={setNote} maxLength={200} error={noteError} optional={refunding?.method !== 'etransfer'} />
      </Dialog>
    </>
  );
}

const styles = StyleSheet.create({
  deposit: { padding: space['4'], gap: space['3'] },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: space['2'] },
  flex: { flex: 1 },
});
