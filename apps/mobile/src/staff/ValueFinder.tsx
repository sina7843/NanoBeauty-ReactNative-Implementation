import { instrumentSchema, lookupResponseSchema, type Instrument } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { router, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAuth } from '../auth/AuthProvider';
import { newIdempotencyKey } from '../booking/visits';
import { Banner, Button, Card, Dialog, EmptyState, ListGroup, ListRow, SegmentedControl, Text, TextField, useToast } from '../components';
import { t } from '../i18n';
import { money } from '../i18n/format';
import { ApiError } from '../api/client';
import { problemOf, problemText } from './api';
import { humanize } from './readable';

const valueOf = (i: Instrument) => (i.sessions ? t('redeem.left', { left: `${i.sessions.remaining}/${i.sessions.total}` }) : money((i.balanceCents ?? 0) / 100));
/** STF-11 gift row: "$100 of $100 · for Sara M." */
const giftValue = (i: Instrument) =>
  i.kind === 'gift_card' && i.gift?.amountCents != null
    ? [t('lookup.giftOf', { balance: money((i.balanceCents ?? 0) / 100), amount: money(i.gift.amountCents / 100) }), i.gift.recipientName ? t('lookup.giftFor', { name: i.gift.recipientName }) : null].filter(Boolean).join(' · ')
    : valueOf(i);
/** An unclaimed gift card is used at the desk only with its code (D-N12-A1, NG-API-1). */
const needsCode = (i: Instrument) => i.kind === 'gift_card' && !!i.gift && !i.gift.claimedAt;
export type SearchBy = 'phone' | 'reference';

/**
 * STF-11 lookup and STF-25 counter redemption. Nothing is subtracted on the phone: the staff member confirms, the
 * server writes the ledger entry, and the receipt shows the balance the server returned (no optimistic decrement).
 */
export function ValueFinder({
  redeem,
  initialQuery,
  initialBy,
}: {
  redeem: boolean;
  /** Lookup → "Redeem at the desk" carries the search over. */
  initialQuery?: string;
  initialBy?: SearchBy;
}) {
  const { session, me } = useAuth();
  const can = (p: string) => !!me?.permissions.includes(p as never);
  const toast = useToast();
  const [q, setQ] = useState(initialQuery ?? '');
  // STF-11 "Search by" Phone / Reference (NG-ST-15).
  const [by, setBy] = useState<SearchBy>(initialBy ?? 'phone');
  const [searched, setSearched] = useState<{ by: SearchBy; term: string } | null>(null);
  const [code, setCode] = useState('');
  const [result, setResult] = useState<ReturnType<typeof lookupResponseSchema.parse> | null>(null);
  const [searching, setSearching] = useState(false);
  const [picked, setPicked] = useState<Instrument | null>(null);
  const [qty, setQty] = useState('');
  const [reference, setReference] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [key, setKey] = useState(newIdempotencyKey);
  const [receipt, setReceipt] = useState<{ used: string; after: Instrument } | null>(null);

  useEffect(() => {
    if (initialQuery) find();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function find() {
    const term = q.trim();
    if (!term) return;
    setSearching(true);
    setReceipt(null);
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

  const n = Number(qty.replace(/[$,\s]/g, ''));
  const codeOk = !picked || !needsCode(picked) || code.trim().length >= 6;
  const valid = picked && codeOk && Number.isFinite(n) && n > 0 && (picked.sessions ? Number.isInteger(n) && n <= picked.sessions.remaining : Math.round(n * 100) <= (picked.balanceCents ?? 0));
  const what = picked?.sessions ? (n === 1 ? t('redeem.oneSession') : t('redeem.nSessions', { count: n })) : money(n);

  async function confirm() {
    if (!picked || !valid) return;
    setBusy(true);
    try {
      const body = {
        instrumentId: picked.id,
        ...(picked.sessions ? { sessions: n } : { amountCents: Math.round(n * 100) }),
        ...(reference.trim() ? { reference: reference.trim() } : {}),
        // The code the person at the desk presented (searched by reference, or typed in for this card).
        ...(needsCode(picked) && code.trim() ? { code: code.trim() } : {}),
        idempotencyKey: key,
      };
      const after = instrumentSchema.parse((await session.authed('/v1/staff/redemptions', { method: 'POST', body })).body);
      setReceipt({ used: what, after });
      setResult((r) => (r ? { ...r, instruments: r.instruments.map((i) => (i.id === after.id ? after : i)) } : r));
      setPicked(null);
      setQty('');
      setReference('');
      setKey(newIdempotencyKey());
    } catch (e) {
      // Same key on retry: a lost response can't redeem twice. The server's own sentence when it gives one
      // ("Enter the gift card code…", "That code doesn't match…", "Another staff member must…").
      const p = problemOf(e);
      if (e instanceof ApiError && e.code === 'forbidden') toast({ tone: 'warning', message: p.message ?? t('redeem.self') });
      else toast({ tone: 'danger', message: p.kind === 'conflict' ? t('redeem.conflict') : problemText(e) });
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  }

  return (
    <>
      <SegmentedControl
        label={t('lookup.by')}
        options={[t('lookup.phone'), t('lookup.reference')]}
        value={by === 'phone' ? t('lookup.phone') : t('lookup.reference')}
        onChange={(v) => setBy(v === t('lookup.phone') ? 'phone' : 'reference')}
      />
      <TextField
        label={by === 'phone' ? t('lookup.phoneField') : t('lookup.referenceField')}
        value={q}
        onChangeText={setQ}
        autoCapitalize={by === 'phone' ? 'none' : 'characters'}
        keyboardType={by === 'phone' ? 'phone-pad' : 'default'}
        returnKeyType="search"
        onSubmitEditing={find}
      />
      <Button variant="secondary" loading={searching} onPress={find}>
        {t('redeem.search')}
      </Button>
      {receipt ? (
        <Card>
          <Text variant="overline" tone="inkMuted">
            {t('redeem.receipt')}
          </Text>
          <Text variant="titleLg">{receipt.after.label}</Text>
          <Text variant="body">{`−${receipt.used} · ${valueOf(receipt.after)}`}</Text>
        </Card>
      ) : null}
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
            subtitle={result.customer.phoneMasked}
            chevron={can('customers.view')}
            onPress={can('customers.view') ? () => router.push(`/staff/customers/${result.customer!.id}` as Href) : undefined}
          />
        </ListGroup>
      ) : null}
      {result && (result.customer || result.instruments.length) ? (
        <ListGroup header={t('lookup.value')} footer={result.instruments.length ? undefined : t('lookup.noValue')}>
          {result.instruments.map((i) => {
            const giftLink = !redeem && i.kind === 'gift_card' && can('giftcard.actions');
            const pick = redeem && i.status === 'active';
            return (
              <ListRow
                key={i.id}
                icon={i.kind === 'gift_card' ? 'gift' : i.sessions ? 'package' : 'wallet'}
                title={i.label}
                subtitle={[giftValue(i), i.status !== 'active' ? humanize(i.status) : null, i.last4 ? `GC-${i.last4}` : null].filter(Boolean).join(' · ')}
                value={giftLink ? t('lookup.actions') : undefined}
                chevron={pick || giftLink}
                onPress={pick ? () => setPicked(i) : giftLink ? () => router.push(`/staff/gift-cards/${i.id}` as Href) : undefined}
              />
            );
          })}
        </ListGroup>
      ) : null}
      {!redeem && result?.instruments.some((i) => i.status === 'active') && can('value.redeem') ? (
        <Button variant="secondary" icon="hand-coins" fullWidth onPress={() => router.push({ pathname: '/staff/redeem', params: { q: searched?.term ?? q.trim(), by: searched?.by ?? by } })}>
          {t('lookup.redeem')}
        </Button>
      ) : null}
      {redeem && picked ? (
        <Card>
          <Text variant="headline">{picked.label}</Text>
          <Text variant="caption" tone="inkMuted">
            {valueOf(picked)}
          </Text>
          <View style={styles.gap}>
            <TextField label={picked.sessions ? t('redeem.sessions') : t('redeem.amount')} value={qty} onChangeText={setQty} keyboardType={picked.sessions ? 'number-pad' : 'decimal-pad'} />
            {needsCode(picked) && searched?.by !== 'reference' ? (
              <TextField label={t('redeem.giftCode')} value={code} onChangeText={setCode} maxLength={40} autoCapitalize="characters" />
            ) : null}
            <TextField label={t('redeem.reference')} value={reference} onChangeText={setReference} maxLength={40} autoCapitalize="characters" />
            <Button disabled={!valid} onPress={() => setConfirming(true)}>
              {t('redeem.confirm')}
            </Button>
          </View>
        </Card>
      ) : null}
      {redeem && !result ? <Banner tone="info" title={t('redeem.confirmBody')} /> : null}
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
          {t('redeem.confirmBody')}
        </Text>
      </Dialog>
    </>
  );
}

const styles = StyleSheet.create({ gap: { gap: space['3'], marginTop: space['3'] } });
