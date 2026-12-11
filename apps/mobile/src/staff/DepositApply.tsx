import { customerProfileSchema, depositApplyResultSchema, depositInstrumentSchema, type DepositInstrument } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { useQueryClient } from '@tanstack/react-query';
import { router, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { z } from 'zod';
import { ApiError } from '../api/client';
import { useAuth } from '../auth/AuthProvider';
import { newIdempotencyKey } from '../booking/visits';
import { AsyncStatus, Banner, Button, Card, Icon, ListGroup, ListRow, SearchField, Skeleton, Text, useToast } from '../components';
import { t } from '../i18n';
import { clinicDay, moneyExact } from '../i18n/format';
import { useSettings } from '../settings/useSettings';
import { problemText, useStaffQuery } from './api';
import { StaffScreen } from './StaffScreen';

type Done = { reference: string; notified: boolean; amountCAD: number; undoUntil: number };

/**
 * STF-25 `kind=deposit` (NANO-16, D-QA-49): found → "Apply deposit" → done with the redemption reference and a
 * 10-minute "Undo". The server writes the ledger and says whether the customer was notified; Undo disappears when
 * the server's window closes (counted from the server's clock, not the phone's).
 */
export function DepositApply({ customerId, depositId }: { customerId: string; depositId: string }) {
  const { session } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const tz = useSettings().data?.data.clinic.timezone ?? 'America/Vancouver';
  const profile = useStaffQuery(['customer', customerId], `/v1/staff/customers/${customerId}`, customerProfileSchema, !!customerId);
  // Kept once found: after applying, the profile (unused deposits only) no longer lists it.
  const [snap, setSnap] = useState<DepositInstrument | null>(null);
  const deposit = snap ?? profile.data?.deposits?.find((d) => d.id === depositId) ?? null;
  const [key, setKey] = useState(newIdempotencyKey);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Done | null>(null);
  const [now, setNow] = useState(() => Date.now());
  // The search field shows who this is ("Maria Chen · (604) 555-0123") until staff type another client.
  const [typed, setQ] = useState<string | null>(null);
  const p = profile.data;
  const q = typed ?? (p ? [p.name, p.phone].filter(Boolean).join(' · ') : '');
  const first = p?.name?.split(' ')[0] ?? null;
  const canUndo = !!done && now < done.undoUntil;

  // Re-render once when the undo window closes, so the button goes away on time.
  useEffect(() => {
    if (!done || now >= done.undoUntil) return;
    const id = setTimeout(() => setNow(Date.now()), Math.max(0, done.undoUntil - Date.now()) + 50);
    return () => clearTimeout(id);
  }, [done, now]);

  const refresh = () => void queryClient.invalidateQueries({ queryKey: ['staff', 'customer', customerId] });

  async function apply() {
    if (!deposit) return;
    setBusy(true);
    try {
      const r = depositApplyResultSchema.parse((await session.authed(`/v1/staff/deposits/${deposit.id}/apply`, { method: 'POST', body: { idempotencyKey: key } })).body);
      setSnap(deposit);
      const left = Date.parse(r.undoUntil) - Date.parse(r.asOf);
      setNow(Date.now());
      setDone({ reference: r.reference, notified: r.notified, amountCAD: r.deposit.amountCAD, undoUntil: Date.now() + left });
      refresh();
    } catch (e) {
      // Same key on retry: a lost response can't apply twice.
      toast({ tone: 'danger', message: e instanceof ApiError && e.code === 'conflict' ? (e.info.serverMessage ?? t('sdep.gone')) : problemText(e) });
    } finally {
      setBusy(false);
    }
  }

  async function undo() {
    if (!deposit) return;
    setBusy(true);
    try {
      const r = z.object({ deposit: depositInstrumentSchema }).parse((await session.authed(`/v1/staff/deposits/${deposit.id}/undo`, { method: 'POST', body: {} })).body);
      setSnap(r.deposit);
      setDone(null);
      setKey(newIdempotencyKey());
      toast({ tone: 'success', message: t('sdep.undone') });
      refresh();
    } catch (e) {
      if (e instanceof ApiError && e.code === 'UNDO_EXPIRED') {
        setDone((d) => (d ? { ...d, undoUntil: 0 } : d));
        toast({ tone: 'warning', message: t('sdep.undoExpired') });
      } else toast({ tone: 'danger', message: problemText(e) });
    } finally {
      setBusy(false);
    }
  }

  const footer = done ? (
    <>
      <Button variant="secondary" fullWidth onPress={() => router.replace('/staff/redeem')}>
        {t('redeem.next')}
      </Button>
      {canUndo ? (
        <Button variant="tertiary" icon="arrow-counter-clockwise" fullWidth loading={busy} onPress={undo}>
          {t('sdep.undo')}
        </Button>
      ) : null}
    </>
  ) : deposit && deposit.status === 'unused' ? (
    <Button fullWidth loading={busy} onPress={apply}>
      {t('sdep.applyButton')}
    </Button>
  ) : undefined;

  const name = first ?? t('sdep.client');
  const body = done
    ? done.notified
      ? t(canUndo ? 'sdep.doneNotified' : 'sdep.doneNotifiedNoUndo', { name })
      : t(canUndo ? 'sdep.doneQuiet' : 'sdep.doneQuietNoUndo')
    : '';

  return (
    <StaffScreen title={t('redeem.titleDesk')} back={{ to: `/staff/customers/${customerId}` as Href, label: p?.name ?? t('cust.title') }} footer={footer}>
      <SearchField
        value={q}
        onChangeText={setQ}
        placeholder={t('redeem.find')}
        capitalize="characters"
        // Another client: the usual STF-25 search.
        onSubmit={() => router.replace({ pathname: '/staff/redeem', params: { q: q.trim() } })}
      />
      {!p ? (
        profile.isError ? (
          <Banner tone="danger" title={t('error.title')} action={<Button variant="secondary" size="sm" onPress={() => profile.refetch()}>{t('error.retry')}</Button>}>
            {t('error.body')}
          </Banner>
        ) : (
          <Skeleton lines={4} media={false} />
        )
      ) : !deposit ? (
        <Banner tone="warning" title={t('sdep.gone')} />
      ) : (
        <>
          <ListGroup header={t('redeem.choose')}>
            <ListRow
              icon="hand-coins"
              title={t('sdep.choose')}
              subtitle={deposit.serviceLabel ? t('sdep.chooseSub', { treatment: deposit.serviceLabel }) : t('sdep.unused')}
              value={moneyExact(deposit.amountCAD)}
              chevron={false}
            />
          </ListGroup>
          {done ? (
            <AsyncStatus state="success" title={t('sdep.doneTitle', { amount: moneyExact(done.amountCAD) })} reference={done.reference}>
              {body}
            </AsyncStatus>
          ) : deposit.status === 'unused' ? (
            <>
              <Text variant="titleMd" accessibilityRole="header">
                {first ? t('sdep.question', { name: first, amount: moneyExact(deposit.amountCAD) }) : t('sdep.questionNoName', { amount: moneyExact(deposit.amountCAD) })}
              </Text>
              <Card>
                {(
                  [
                    [t('sdep.deposit'), moneyExact(deposit.amountCAD)],
                    [t('sdep.for'), deposit.serviceLabel],
                    [t('sdep.paidWith'), deposit.methodLabel ?? null],
                    [t('sdep.paidOn'), clinicDay(deposit.paidAt, tz)],
                  ] as [string, string | null][]
                )
                  .filter((r): r is [string, string] => !!r[1])
                  .map(([label, value]) => (
                    <View key={label} style={styles.line} accessible accessibilityLabel={`${label}, ${value}`}>
                      <Text variant="caption" tone="inkMuted" style={styles.label}>
                        {label}
                      </Text>
                      <Text variant="body" style={styles.flex}>
                        {value}
                      </Text>
                    </View>
                  ))}
                <View style={styles.note}>
                  <Icon name="info" size={14} tone="inkMuted" />
                  <Text variant="caption" tone="inkMuted" style={styles.flex}>
                    {t('sdep.note')}
                  </Text>
                </View>
              </Card>
            </>
          ) : (
            <Banner tone="warning" title={t('sdep.gone')} />
          )}
        </>
      )}
    </StaffScreen>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'baseline', gap: space['3'], paddingVertical: space['1'] },
  label: { width: 96 },
  note: { flexDirection: 'row', alignItems: 'center', gap: space['2'], marginTop: space['3'] },
  flex: { flex: 1 },
});
