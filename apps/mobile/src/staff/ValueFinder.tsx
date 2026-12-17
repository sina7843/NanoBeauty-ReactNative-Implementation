import { customerProfileSchema, instrumentSchema, lookupResponseSchema, type Instrument } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { z } from 'zod';
import { useAuth } from '../auth/AuthProvider';
import { newIdempotencyKey } from '../booking/visits';
import { AsyncStatus, Banner, Button, Card, Dialog, EmptyState, ListGroup, ListRow, SearchField, SegmentedControl, Text, TextField, useToast } from '../components';
import { StaffScreen } from './StaffScreen';
import { t } from '../i18n';
import { money } from '../i18n/format';
import { ApiError } from '../api/client';
import { useSettings } from '../settings/useSettings';
import { depositTitle } from '../payments/InstrumentView';
import { problemOf, problemText, useStaffQuery } from './api';
import { IntField } from './IntField';
import { MoneyField } from './MoneyField';
import { humanize } from './readable';

/** An unclaimed gift card is used at the desk only with its code (D-N12-A1, NG-API-1). */
const needsCode = (i: Instrument) => i.kind === 'gift_card' && !!i.gift && !i.gift.claimedAt;
/** Nobody's Wallet shows an unclaimed gift, so nobody is notified (NG-ST-10). */
const inAWallet = (i: Instrument) => !needsCode(i);
export type SearchBy = 'phone' | 'reference';

/** STF-25 has one search field: a 10-digit number is a phone, anything else a gift code (R4-STF-10). */
export const searchModeOf = (term: string): SearchBy => (term.replace(/\D/g, '').length >= 10 && /^[\d\s()+.-]+$/.test(term) ? 'phone' : 'reference');

/** "Mar 2027" in the clinic's zone. */
const monthYear = (iso: string, tz: string) => new Intl.DateTimeFormat('en-GB', { month: 'short', year: 'numeric', timeZone: tz }).format(new Date(iso));

/** STF-11 value row subtitle and value column (N-STF-12): gift "$100 of $100 · for Sara M.", package "2 left · expires Mar 2027", credit "$25". */
export function valueRow(i: Instrument, tz: string, redeem = false, neededCents?: number): { subtitle?: string; value?: string } {
  const state = i.status !== 'active' ? humanize(i.status) : null;
  // STF-25: "2 of 4 left · expires Mar 2027", "Balance $100", "Balance $40 · needed $210".
  if (redeem && !i.sessions)
    return { subtitle: [t('redeem.balance', { amount: money((i.balanceCents ?? 0) / 100) }), neededCents ? t('redeem.needed', { amount: money(neededCents / 100) }) : null, state].filter(Boolean).join(' · ') };
  if (i.sessions) return { subtitle: [redeem ? t('redeem.leftOf', { n: i.sessions.remaining, total: i.sessions.total }) : t('redeem.leftN', { n: i.sessions.remaining }), i.expiresAt ? t('redeem.expires', { when: monthYear(i.expiresAt, tz) }) : null, state].filter(Boolean).join(' · ') };
  if (i.kind === 'gift_card' && i.gift?.amountCents != null)
    return { subtitle: [t('lookup.giftOf', { balance: money((i.balanceCents ?? 0) / 100), amount: money(i.gift.amountCents / 100) }), i.gift.recipientName ? t('lookup.giftFor', { name: i.gift.recipientName }) : null, state].filter(Boolean).join(' · ') };
  return { subtitle: state ?? undefined, value: money((i.balanceCents ?? 0) / 100) };
}

type Done = { title: string; body: string; reference: string };

/**
 * STF-11 lookup and STF-25 counter redemption (found / notenough / done, NG-ST-23). Nothing is subtracted on the
 * phone: the staff member confirms, the server writes the ledger entry and returns its reference, and the done
 * state shows the balance the server returned (no optimistic decrement).
 */
export function ValueFinder({
  title,
  redeem,
  initialQuery,
  initialBy,
}: {
  title: string;
  redeem: boolean;
  /** Lookup → "Redeem at the desk" carries the search over. */
  initialQuery?: string;
  initialBy?: SearchBy;
}) {
  const { session, me } = useAuth();
  const tz = useSettings().data?.data.clinic.timezone ?? 'America/Vancouver';
  const can = (p: string) => !!me?.permissions.includes(p as never);
  const toast = useToast();
  const [q, setQ] = useState(initialQuery ?? '');
  // STF-11 "Search by" Phone / Reference (NG-ST-15).
  const [byState, setBy] = useState<SearchBy>(initialBy ?? 'phone');
  const [searched, setSearched] = useState<{ by: SearchBy; term: string } | null>(null);
  const [code, setCode] = useState('');
  const [result, setResult] = useState<ReturnType<typeof lookupResponseSchema.parse> | null>(null);
  const [searching, setSearching] = useState(false);
  const [picked, setPicked] = useState<Instrument | null>(null);
  const [sessions, setSessions] = useState<number | null>(1);
  const [due, setDue] = useState<number | null>(null);
  const [reference, setReference] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [key, setKey] = useState(newIdempotencyKey);
  const [done, setDone] = useState<Done | null>(null);

  useEffect(() => {
    if (initialQuery) find();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // NF-53: back from STF-25 kind=deposit (or anywhere), the found client's value is read again, so an applied payment
  // isn't still offered. Quietly: the picked row and the done receipt stay as they are.
  const seen = useRef(false);
  const latest = useRef({ searched, busy: false });
  latest.current = { searched, busy: !!done || !!picked };
  useFocusEffect(
    useCallback(() => {
      if (!seen.current) {
        seen.current = true;
        return;
      }
      const { searched: s, busy: b } = latest.current;
      if (!s || b) return;
      const param = s.by === 'phone' ? `phone=${encodeURIComponent(s.term)}` : `code=${encodeURIComponent(s.term)}`;
      session
        .authed(`/v1/staff/lookup?${param}`)
        .then((r) => setResult(lookupResponseSchema.parse(r.body)))
        .catch(() => undefined);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  async function find() {
    const term = q.trim();
    if (!term) return;
    const by = redeem ? searchModeOf(term) : byState;
    setSearching(true);
    setDone(null);
    setPicked(null);
    try {
      const param = by === 'phone' ? `phone=${encodeURIComponent(term)}` : `code=${encodeURIComponent(term)}`;
      setResult(lookupResponseSchema.parse((await session.authed(`/v1/staff/lookup?${param}`)).body));
      setSearched({ by, term });
      setCode(by === 'reference' ? term : '');
    } catch (e) {
      toast({ tone: 'danger', message: problemText(e) });
    } finally {
      setSearching(false);
    }
  }

  function nextClient() {
    setDone(null);
    setResult(null);
    setPicked(null);
    setQ('');
    setSearched(null);
    setCode('');
    setDue(null);
    setSessions(1);
    setReference('');
  }

  const balance = (picked?.balanceCents ?? 0) / 100;
  const dueCents = due === null ? 0 : Math.round(due * 100);
  const short = !!picked && !picked.sessions && due !== null && dueCents > (picked.balanceCents ?? 0);
  // Not enough on the card: use what's there; the rest is paid by card at the desk.
  const useCents = picked?.sessions ? 0 : short ? (picked?.balanceCents ?? 0) : dueCents;
  const codeOk = !picked || !needsCode(picked) || code.trim().length >= 6;
  const valid = !!picked && codeOk && (picked.sessions ? sessions !== null && sessions >= 1 && sessions <= picked.sessions.remaining : useCents > 0);
  const what = picked?.sessions ? t('redeem.nSessions', { count: sessions ?? 0 }) : money(useCents / 100);
  const owner = result?.customer?.relation === 'buyer' ? null : (result?.customer?.name?.split(' ')[0] ?? null);
  const policy = picked && inAWallet(picked) ? t('redeem.policy') : t('redeem.policyUnclaimed');
  // NF-50/NF-51: the client's profile gives each payment's plan and the e-Transfers still waiting for the clinic
  // (STF-25 c08 `paid=pending`); same query key as STF-25 kind=deposit and STF-27, so one refresh covers all three.
  const cid = redeem ? (result?.customer?.id ?? null) : null;
  const profile = useStaffQuery(['customer', cid], `/v1/staff/customers/${cid}`, customerProfileSchema, !!cid && can('prepay.deposit.apply'));
  const planOf = (id: string) => profile.data?.deposits?.find((d) => d.id === id)?.plan;
  const waiting = (cid && profile.data?.pendingEtransfers) || [];

  async function confirm() {
    if (!picked || !valid) return;
    setBusy(true);
    try {
      const body = {
        instrumentId: picked.id,
        ...(picked.sessions ? { sessions } : { amountCents: useCents }),
        ...(reference.trim() ? { reference: reference.trim() } : {}),
        // The code the person at the desk presented (searched by reference, or typed in for this card).
        ...(needsCode(picked) && code.trim() ? { code: code.trim() } : {}),
        idempotencyKey: key,
      };
      const after = instrumentSchema.extend({ reference: z.string() }).parse((await session.authed('/v1/staff/redemptions', { method: 'POST', body })).body);
      const left = after.sessions ? t('redeem.nSessions', { count: after.sessions.remaining }) : money((after.balanceCents ?? 0) / 100);
      setDone({
        title: picked.sessions ? t('redeem.doneSession', { count: sessions ?? 1 }) : t('redeem.doneAmount', { amount: money(useCents / 100) }),
        body: inAWallet(picked) && owner ? t('redeem.doneBody', { name: owner, left }) : t('redeem.doneLeft', { left }),
        reference: after.reference,
      });
      setResult((r) => (r ? { ...r, instruments: r.instruments.map((i) => (i.id === after.id ? after : i)) } : r));
      setPicked(null);
      setKey(newIdempotencyKey());
    } catch (e) {
      // Same key on retry: a lost response can't redeem twice. The server's own sentence when it gives one
      // ("Enter the gift card code…", "That code doesn't match…", "Another staff member must…").
      const p = problemOf(e);
      if (e instanceof ApiError && e.code === 'forbidden') toast({ tone: 'warning', message: p.message ?? t('redeem.self') });
      else toast({ tone: 'danger', message: p.kind === 'conflict' ? (p.message ?? t('redeem.conflict')) : problemText(e) });
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  }

  // STF-25: the CTA and, once done, "Next client" sit in the bottom bar (R4-STF-10).
  const footer = redeem ? (
    done ? (
      <Button variant="secondary" fullWidth onPress={nextClient}>
        {t('redeem.next')}
      </Button>
    ) : picked ? (
      <Button fullWidth disabled={!valid} onPress={() => setConfirming(true)}>
        {short ? t('redeem.useAndRest', { have: money(balance) }) : t('redeem.useWhat', { what })}
      </Button>
    ) : undefined
  ) : undefined;

  return (
    <StaffScreen title={title} footer={footer}>
      {/* STF-11 only: STF-25 has one field and works out phone vs gift code from what is typed. */}
      {!redeem ? (
        <SegmentedControl
          label={t('lookup.by')}
          options={[t('lookup.phone'), t('lookup.reference')]}
          value={byState === 'phone' ? t('lookup.phone') : t('lookup.reference')}
          onChange={(v) => setBy(v === t('lookup.phone') ? 'phone' : 'reference')}
        />
      ) : null}
      <SearchField
        value={q}
        onChangeText={setQ}
        placeholder={redeem ? t('redeem.find') : byState === 'phone' ? t('lookup.phoneField') : t('lookup.referenceField')}
        keyboardType={!redeem && byState === 'phone' ? 'phone-pad' : 'default'}
        capitalize={!redeem && byState === 'phone' ? 'none' : 'characters'}
        onSubmit={find}
      />
      {searching ? <Text variant="caption" tone="inkMuted">{t('common.loading')}</Text> : null}
      {result && !result.customer && !result.instruments.length ? (
        // ST-15: not found is not the same as "found, nothing to redeem".
        <EmptyState icon="magnifying-glass" title={t('lookup.notFound')}>
          {t('lookup.notFoundBody')}
        </EmptyState>
      ) : null}
      {result?.customer ? (
        <ListGroup header={result.customer.relation === 'buyer' ? t('lookup.boughtBy') : t('lookup.customer')}>
          <ListRow
            icon="user-circle"
            title={result.customer.name ?? '—'}
            subtitle={result.customer.phone}
            chevron={can('customers.view')}
            onPress={can('customers.view') ? () => router.push(`/staff/customers/${result.customer!.id}` as Href) : undefined}
          />
        </ListGroup>
      ) : null}
      {result && (result.customer || result.instruments.length) ? (
        <ListGroup header={redeem ? t('redeem.choose') : t('lookup.value')} footer={result.instruments.length || waiting.length ? undefined : t('lookup.noValue')}>
          {waiting.map((e) => (
            // Not value yet: STF-25 c08 shows the warning, "Open e-Transfers" and a disabled Apply.
            <ListRow
              key={e.reference}
              icon={e.plan === 'full' || e.plan === 'financed' ? 'seal-check' : 'hand-coins'}
              title={depositTitle(e.plan)}
              subtitle={t('sdep.etSub', { reference: e.reference })}
              value={money(e.amountCAD)}
              chevron={!done}
              onPress={done ? undefined : () => router.push({ pathname: '/staff/redeem', params: { kind: 'deposit', customer: cid!, deposit: e.reference } })}
            />
          ))}
          {result.instruments.map((i) => {
            // NANO-16: a deposit is applied whole on its own screen (STF-25 kind=deposit), never part-redeemed here.
            if (i.kind === 'deposit') {
              const unused = i.status === 'active' && (i.balanceCents ?? 0) > 0;
              // Applied or refunded deposits are history (WAL-06), not value to use.
              if (!unused) return null;
              const open = redeem && unused && !done && can('prepay.deposit.apply') && !!result.customer;
              return (
                <ListRow
                  key={i.id}
                  icon={planOf(i.id) === 'full' || planOf(i.id) === 'financed' ? 'seal-check' : 'hand-coins'}
                  title={depositTitle(planOf(i.id))}
                  subtitle={t('sdep.chooseSub', { treatment: i.label })}
                  value={open ? t('sdep.use') : money((i.balanceCents ?? 0) / 100)}
                  chevron={open}
                  onPress={open ? () => router.push({ pathname: '/staff/redeem', params: { kind: 'deposit', customer: result.customer!.id, deposit: i.id } }) : undefined}
                />
              );
            }
            const giftLink = !redeem && i.kind === 'gift_card' && can('giftcard.actions');
            const pick = redeem && i.status === 'active' && !done;
            const row = valueRow(i, tz, redeem, short && picked?.id === i.id ? dueCents : undefined);
            return (
              <ListRow
                key={i.id}
                icon={i.kind === 'gift_card' ? 'gift' : i.sessions ? 'package' : 'wallet'}
                title={i.label}
                subtitle={row.subtitle}
                value={pick ? (i.sessions ? t('redeem.useOne') : short && picked?.id === i.id ? t('redeem.useN', { amount: money(balance) }) : t('redeem.useAmount')) : giftLink ? t('lookup.actions') : row.value}
                chevron={pick || giftLink}
                onPress={
                  pick
                    ? () => {
                        setPicked(i);
                        setSessions(1);
                        setDue(null);
                      }
                    : giftLink
                      ? () => router.push(`/staff/gift-cards/${i.id}` as Href)
                      : undefined
                }
              />
            );
          })}
        </ListGroup>
      ) : null}
      {done ? (
        <AsyncStatus state="success" title={done.title} reference={done.reference}>
          {done.body}
        </AsyncStatus>
      ) : null}
      {!redeem && result?.instruments.some((i) => i.status === 'active') && can('value.redeem') ? (
        <Button variant="secondary" icon="hand-coins" fullWidth onPress={() => router.push({ pathname: '/staff/redeem', params: { q: searched?.term ?? q.trim(), by: searched?.by ?? byState } })}>
          {t('lookup.redeem')}
        </Button>
      ) : null}
      {redeem && picked ? (
        <Card>
          <Text variant="headline">{picked.label}</Text>
          <View style={styles.gap}>
            {picked.sessions ? (
              <IntField label={t('redeem.sessions')} value={sessions} min={1} max={picked.sessions.remaining} required onValue={(n, ok) => setSessions(ok ? n : null)} />
            ) : (
              <MoneyField label={t('redeem.due')} dollars={due} onDollars={setDue} />
            )}
            {needsCode(picked) && searched?.by !== 'reference' ? <TextField label={t('redeem.giftCode')} value={code} onChangeText={setCode} maxLength={40} autoCapitalize="characters" /> : null}
            <TextField label={t('redeem.reference')} value={reference} onChangeText={setReference} maxLength={40} autoCapitalize="characters" />
            {short ? (
              <Banner tone="warning" title={t('redeem.notEnoughTitle')}>
                {t('redeem.notEnough', { have: money(balance), rest: money((dueCents - (picked.balanceCents ?? 0)) / 100) })}
              </Banner>
            ) : null}
            {/* BookingSummary rows: what is used and what is left after (STF-25 found). */}
            {valid ? (
              <ListGroup footer={policy}>
                <ListRow title={t('redeem.using')} value={picked.sessions ? t('redeem.usingSessions', { what, label: picked.label }) : what} chevron={false} />
                <ListRow
                  title={t('redeem.leftAfter')}
                  value={picked.sessions ? t('redeem.ofTotal', { left: picked.sessions.remaining - (sessions ?? 0), total: picked.sessions.total }) : money(((picked.balanceCents ?? 0) - useCents) / 100)}
                  chevron={false}
                />
              </ListGroup>
            ) : null}
          </View>
        </Card>
      ) : null}
      <Dialog
        visible={confirming}
        title={t('redeem.confirmTitle', { what, label: picked?.label ?? '' })}
        confirmLabel={t('redeem.confirm')}
        cancelLabel={t('common.cancel')}
        loading={busy}
        onConfirm={confirm}
        onCancel={() => setConfirming(false)}
      >
        <Text variant="body" tone="inkMuted">
          {picked && inAWallet(picked) ? t('redeem.confirmBody') : t('redeem.confirmBodyUnclaimed')}
        </Text>
      </Dialog>
    </StaffScreen>
  );
}

const styles = StyleSheet.create({ gap: { gap: space['3'], marginTop: space['3'] } });
