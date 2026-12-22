import { customerProfileSchema, depositApplyResultSchema, depositInstrumentSchema, type DepositInstrument, type Settlement } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { useQueryClient } from '@tanstack/react-query';
import { router, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { z } from 'zod';
import { ApiError } from '../api/client';
import { useAuth } from '../auth/AuthProvider';
import { newIdempotencyKey } from '../booking/visits';
import { AsyncStatus, Banner, Button, Card, Icon, ListGroup, ListRow, SearchField, Skeleton, Text, useToast } from '../components';
import { t } from '../i18n';
import { moneyExact } from '../i18n/format';
import { depositTitle } from '../payments/InstrumentView';
import { useTheme } from '../theme/ThemeProvider';
import { problemText, useStaffQuery } from './api';
import { MoneyField } from './MoneyField';
import { StaffScreen } from './StaffScreen';

type Done = { reference: string; notified: boolean; amountCAD: number; undoUntil: number; settlement: Settlement | null };

/**
 * STF-25 `kind=deposit` / `kind=full` (NANO-16, D-QA-49; NANO-17, D-QA-61): found → "Bill today" and the summary →
 * "Apply" → done with the redemption reference and a 10-minute "Undo". The server settles the payment against the bill
 * (`settlePrepayment`: redeem the bill, the rest to clinic credit, or "Collect $X at the POS") and says whether the
 * customer was notified; Undo disappears when the server's window closes (counted from the server's clock, not the
 * phone's) and is refused with the server's message once part of that credit is spent. An e-Transfer the clinic hasn't
 * marked received (`paid=pending`) can't be applied: the warning and "Open e-Transfers" take its place.
 */
export function DepositApply({ customerId, depositId }: { customerId: string; depositId: string }) {
  const { fontScale } = useWindowDimensions();
  const stack = fontScale >= 1.5; // NF-91: label above value from 150 %
  const { session } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const { colors } = useTheme();
  const profile = useStaffQuery(['customer', customerId], `/v1/staff/customers/${customerId}`, customerProfileSchema, !!customerId);
  // Kept once found: after applying, the profile (unused deposits only) no longer lists it.
  const [snap, setSnap] = useState<DepositInstrument | null>(null);
  // NF-87: the route may still carry the e-Transfer's code; once received, the deposit has its own id and keeps the code as `reference`.
  const deposit = snap ?? profile.data?.deposits?.find((d) => d.id === depositId || (d.method === 'etransfer' && d.reference === depositId)) ?? null;
  // `paid=pending`: the id is the e-Transfer's code, still waiting for the clinic (never value until it is received).
  const waiting = !deposit ? (profile.data?.pendingEtransfers ?? []).find((e) => e.reference === depositId) ?? null : null;
  // "Bill today": starts at what was paid ahead; staff type the POS total (D-QA-61).
  const [bill, setBill] = useState<number | null | undefined>(undefined);
  const paidCAD = deposit?.amountCAD ?? 0;
  const billCAD = bill === undefined ? paidCAD : bill;
  const billC = billCAD === null ? null : Math.round(billCAD * 100);
  const paidC = Math.round(paidCAD * 100);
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

  // NF-53: the client, Staff home KPIs and Today follow an apply / undo (the Redeem lookup refetches on focus).
  const refresh = () => {
    for (const k of [['customer', customerId], ['home'], ['today']]) void queryClient.invalidateQueries({ queryKey: ['staff', ...k] });
  };

  async function apply() {
    if (!deposit) return;
    setBusy(true);
    try {
      const r = depositApplyResultSchema.parse((await session.authed(`/v1/staff/deposits/${deposit.id}/apply`, { method: 'POST', body: { idempotencyKey: key, billCAD } })).body);
      setSnap(deposit);
      const left = Date.parse(r.undoUntil) - Date.parse(r.asOf);
      setNow(Date.now());
      setDone({ reference: r.reference, notified: r.notified, amountCAD: r.settlement?.appliedCAD ?? r.deposit.amountCAD, undoUntil: Date.now() + left, settlement: r.settlement ?? null });
      refresh();
    } catch (e) {
      // Same key on retry: a lost response can't apply twice.
      // 409: no longer unused, or ETRANSFER_PENDING (not marked received yet): the server's own sentence.
      toast({ tone: 'danger', message: e instanceof ApiError && e.status === 409 ? (e.info.serverMessage ?? t('sdep.gone')) : problemText(e) });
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
      } else if (e instanceof ApiError && e.status === 409) {
        // CREDIT_USED: "Some of this credit is already used. Ask the Owner." The server's words, shown as sent.
        toast({ tone: 'warning', message: e.info.serverMessage ?? problemText(e) });
      } else toast({ tone: 'danger', message: problemText(e) });
    } finally {
      setBusy(false);
    }
  }

  const footer = waiting ? (
    <>
      <Button variant="secondary" fullWidth onPress={() => router.push('/staff/etransfers')}>
        {t('sdep.openEt')}
      </Button>
      <Button fullWidth disabled>
        {t(waiting.plan === 'full' || waiting.plan === 'financed' ? 'sdep.applyPayment' : 'sdep.applyButton')}
      </Button>
    </>
  ) : done ? (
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
    // More than paid: only what was paid is applied, the rest is collected at the POS (D-QA-61).
    <Button fullWidth loading={busy} disabled={billC === null} onPress={apply}>
      {t('sdep.applyAmount', { amount: moneyExact(billC !== null && billC > paidC ? paidCAD : (billCAD ?? paidCAD)) })}
    </Button>
  ) : undefined;

  const name = first ?? t('sdep.client');
  const plan = deposit?.plan ?? 'deposit';
  const sd = done?.settlement;
  // credit added / collect at the POS first, then who was told, then the Undo window.
  const special = sd && sd.creditCAD > 0 ? t('sdep.doneCredit', { credit: moneyExact(sd.creditCAD), name }) : sd && sd.collectCAD > 0 ? t('sdep.doneCollect', { extra: moneyExact(sd.collectCAD) }) : null;
  const body = done ? [special, done.notified ? t('sdep.doneNotified', { name }) : special ? null : t('sdep.doneQuiet'), canUndo ? t('sdep.undoNote') : null].filter(Boolean).join(' ') : '';
  const diff = billC === null ? 0 : billC - paidC;
  const rows: [string, string][] =
    billC === null
      ? []
      : [
          [t('sdep.row.paidAhead'), moneyExact(paidCAD)],
          [t('sdep.billLabel'), moneyExact(billC / 100)],
          diff < 0 ? [t('sdep.row.toCredit'), moneyExact(-diff / 100)] : diff === 0 ? [t('sdep.row.left'), moneyExact(0)] : [t('sdep.row.collect'), moneyExact(diff / 100)],
        ];
  const policy = billC === null ? undefined : diff < 0 ? t('sdep.pol.less', { diff: moneyExact(-diff / 100), name }) : diff === 0 ? t('sdep.pol.same') : t('sdep.pol.more', { paid: moneyExact(paidCAD), extra: moneyExact(diff / 100) });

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
      ) : waiting ? (
        <>
          <ListGroup header={t('redeem.choose')}>
            <ListRow icon={waiting.plan === 'full' || waiting.plan === 'financed' ? 'seal-check' : 'hand-coins'} title={depositTitle(waiting.plan)} subtitle={waiting.serviceLabel ? t('sdep.waitingSub', { treatment: waiting.serviceLabel }) : t('sdep.waiting')} value={moneyExact(waiting.amountCAD)} chevron={false} />
          </ListGroup>
          <Banner tone="warning" title={t('sdep.pendingTitle')}>
            {t('sdep.pendingBody')}
          </Banner>
        </>
      ) : !deposit ? (
        <Banner tone="warning" title={t('sdep.gone')} />
      ) : (
        <>
          <ListGroup header={t('redeem.choose')}>
            <ListRow
              icon={plan === 'deposit' ? 'hand-coins' : 'seal-check'}
              title={depositTitle(plan)}
              subtitle={deposit.serviceLabel ? t('sdep.chooseSub', { treatment: deposit.serviceLabel }) : t('sdep.unused')}
              value={moneyExact(deposit.amountCAD)}
              chevron={false}
            />
          </ListGroup>
          {done ? (
            <AsyncStatus state="success" title={t(plan === 'deposit' ? 'sdep.doneTitle' : 'sdep.doneFull', { amount: moneyExact(done.amountCAD) })} reference={done.reference}>
              {body}
            </AsyncStatus>
          ) : deposit.status === 'unused' ? (
            <>
              <Text variant="titleMd" accessibilityRole="header">
                {plan === 'deposit'
                  ? first
                    ? t('sdep.question', { name: first, amount: moneyExact(deposit.amountCAD) })
                    : t('sdep.questionNoName', { amount: moneyExact(deposit.amountCAD) })
                  : first
                    ? t('sdep.questionFull', { name: first })
                    : t('sdep.questionFullNoName')}
              </Text>
              <MoneyField
                exact
                label={t('sdep.billLabel')}
                dollars={billCAD}
                onDollars={(v) => {
                  setBill(v);
                  setKey(newIdempotencyKey());
                }}
                helper={t('sdep.billHelp')}
                error={billC === null ? t('sdep.billInvalid') : undefined}
                disabled={busy}
              />
              {rows.length ? (
                // NF-52 (board STF-25 c05 / c11 / c04): one compact card, caption label + value per line, a divider,
                // then the ⓘ note in the same card.
                <Card>
                  {rows.map(([label, value]) => (
                    <View key={label} style={[styles.line, stack && styles.lineStack]} accessible accessibilityLabel={`${label}, ${value}`}>
                      <Text variant="caption" tone="inkMuted" style={stack ? undefined : { width: 128 * Math.min(fontScale, 1.5) }}>
                        {label}
                      </Text>
                      <Text variant="body" style={stack ? undefined : styles.flex}>
                        {value}
                      </Text>
                    </View>
                  ))}
                  {policy ? (
                    <View style={[styles.note, styles.divider, { borderTopColor: colors.line }]}>
                      <Icon name="info" size={20} tone="inkMuted" />
                      <Text variant="caption" tone="inkMuted" style={styles.flex}>
                        {policy}
                      </Text>
                    </View>
                  ) : null}
                </Card>
              ) : null}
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
  lineStack: { flexDirection: 'column', alignItems: 'flex-start', gap: 0 },
  note: { flexDirection: 'row', alignItems: 'center', gap: space['2'], marginTop: space['3'] },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: space['3'] },
  flex: { flex: 1 },
});
