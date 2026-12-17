import type { PrepayChoice, PrepayChoices } from '@nano/contracts';
import { radius, space } from '@nano/design-tokens';
import { Redirect, Stack, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ApiError } from '../../api/client';
import { useAuth } from '../../auth/AuthProvider';
import { SignInGate } from '../../auth/SignInGate';
import { Banner, Button, Icon, Screen, ServiceBasket, Skeleton, Text } from '../../components';
import { FocusPressable } from '../../components/press';
import { basket, useBasket } from '../../booking/basket';
import { summarize } from '../../booking/summary';
import { newIdempotencyKey } from '../../booking/visits';
import { useCatalog } from '../../content/queries';
import { t } from '../../i18n';
import { money, moneyExact } from '../../i18n/format';
import { useIsOnline } from '../../lib/network';
import { createPrepayOrder, orList, usePrepay, usePrepayChoices } from '../../payments/prepay';
import { useSettings } from '../../settings/useSettings';
import { useTheme } from '../../theme/ThemeProvider';

/**
 * `/pay/choose` — PAY-12 "How would you like to pay?" (NANO-17, PAYMENT-RULES §1). The API decides which of deposit,
 * pay in full and pay over time exist for the basket, in what order, and every amount (the fee-inclusive Klarna /
 * Affirm amount included): this screen draws them and never works out a total. `?notsure=1` = "Not sure yet" (an empty
 * basket, deposit only). Continue creates the order for the chosen plan, then goes to PAY-10 (a deposit that can only
 * be paid by e-Transfer) or PAY-01.
 */
export default function PayChoose() {
  const { notsure } = useLocalSearchParams<{ notsure?: string }>();
  return (
    <>
      <Stack.Screen options={{ title: t('pay.title') }} />
      <SignInGate>
        <Choose notSure={notsure === '1'} />
      </SignInGate>
    </>
  );
}

const METHOD_NAME = {
  card: 'ch.method.card',
  apple_pay: 'pay.method.apple_pay',
  google_pay: 'pay.method.google_pay',
  klarna: 'pay.method.klarna',
  affirm: 'pay.method.affirm',
  etransfer: 'pay.method.etransfer',
} as const;

const FULL_ORDER: PrepayChoice['methods'] = ['card', 'apple_pay', 'google_pay', 'etransfer', 'klarna', 'affirm'];

function copyFor(c: PrepayChoice): { title: string; amount: string; sub: string } {
  const amount = moneyExact(c.amountCAD);
  if (c.plan === 'financed') {
    const names = c.methods.filter((m) => m === 'klarna' || m === 'affirm').map((m) => t(METHOD_NAME[m]));
    return { title: t('ch.over.title'), amount, sub: t(names.length === 1 ? 'ch.over.subOne' : 'ch.over.sub', { amount, providers: orList(names.length ? names : [t('pay.method.klarna'), t('pay.method.affirm')]) }) };
  }
  if (c.plan === 'full') {
    // NF-42: the board's order ("Card, Apple Pay, Google Pay or Interac e-Transfer"), whatever order the API lists them in.
    const methods = [...c.methods].sort((a, b) => FULL_ORDER.indexOf(a) - FULL_ORDER.indexOf(b));
    return { title: t('ch.full.title'), amount, sub: t('ch.full.sub', { methods: orList(methods.map((m) => t(METHOD_NAME[m]))) }) };
  }
  const names = c.methods.map((m) => (m === 'card' ? t('ch.method.cardLower') : t(METHOD_NAME[m])));
  return { title: t('ch.deposit.title', { amount: money(c.amountCAD) }), amount, sub: names.length ? t('ch.deposit.sub', { methods: orList(names) }) : t('ch.deposit.subNone') };
}

function Choose({ notSure }: { notSure: boolean }) {
  const prepay = usePrepay();
  const items = useBasket();
  const sent = notSure ? [] : items;
  const wanted = prepay.on && prepay.ready && (prepay.plan === 'deposit' || prepay.plan === 'credit');
  const choices = usePrepayChoices(sent, wanted);
  // Prepay off, an unused prepayment (it opens the gate), or an e-Transfer already waiting: PAY-12 is never shown.
  if (prepay.ready && !wanted) return <Redirect href={prepay.plan === 'pending' && prepay.pending ? prepay.pending.href : '/book/fresha'} />;
  const code = choices.error instanceof ApiError ? choices.error.code : null;
  if (code === 'PREPAY_OFF') return <Redirect href="/book/fresha" />;
  if (choices.data?.skipPayment) return <Redirect href="/book/fresha" />;
  if (!choices.data) {
    return (
      <Screen topInset={false}>
        {choices.isError ? (
          <Banner tone="danger" title={t('error.title')} action={<Button variant="secondary" size="sm" onPress={() => choices.refetch()}>{t('error.retry')}</Button>}>
            {t('error.body')}
          </Banner>
        ) : (
          <Skeleton lines={4} media={false} />
        )}
      </Screen>
    );
  }
  return <Cards data={choices.data} items={sent} notSure={notSure} refetch={() => void choices.refetch()} />;
}

function Cards({ data, items, notSure, refetch }: { data: PrepayChoices; items: ReturnType<typeof basket.get>; notSure: boolean; refetch: () => void }) {
  const router = useRouter();
  const { session } = useAuth();
  const { colors } = useTheme();
  const online = useIsOnline();
  const settings = useSettings().data?.data.settings;
  const catalog = useCatalog().data?.data;
  const [picked, setPicked] = useState<PrepayChoice['plan'] | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<'changed' | 'failed' | null>(null);
  // One idempotency key per plan: a retry of the same tap can't make two orders, another plan is another order.
  const keys = useRef<Record<string, string>>({});
  const list = data.choices;
  const selected = list.find((c) => c.plan === picked) ?? list[0];
  const summary = catalog && items.length ? summarize(items, catalog, settings?.consultation.priceCAD ?? null) : null;
  const deposit = list.find((c) => c.plan === 'deposit');

  async function next() {
    if (!selected) return;
    setBusy(true);
    setFailed(null);
    try {
      keys.current[selected.plan] ??= newIdempotencyKey();
      const order = await createPrepayOrder((path, init) => session.authed(path, init), items, selected.plan, keys.current[selected.plan]!);
      // A deposit that can only be paid by e-Transfer goes straight to PAY-10 (it asks the API for the code itself).
      const etOnly = selected.plan === 'deposit' && selected.methods.length > 0 && selected.methods.every((m) => m === 'etransfer');
      // NF-21: `notsure` rides along so PAY-10's "Choose another way to pay" returns to the same PAY-12.
      const params = { order: order.id, ...(notSure ? { notsure: '1' } : {}) };
      router.push(etOnly ? { pathname: '/pay/etransfer', params } : { pathname: '/pay/method', params });
    } catch (e) {
      const c: string | null = e instanceof ApiError ? e.code : null;
      // Prepay switched off, or already paid (409 conflict): today's hand-off decides.
      if (c === 'PREPAY_OFF' || c === 'conflict') return router.replace('/book/fresha' as Href);
      // 409 CHOICE_NOT_OFFERED: prices or settings changed under us; read the choices again.
      const changed = c === 'CHOICE_NOT_OFFERED' || (e instanceof ApiError && e.status === 409);
      if (changed) refetch();
      setFailed(changed ? 'changed' : 'failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen
      topInset={false}
      footer={
        <>
          <View style={styles.policy}>
            <Icon name="shield-check" size={16} tone="success" />
            <Text variant="caption" tone="inkMuted" style={styles.flex}>
              {t('pay.deposit.policy')}
            </Text>
          </View>
          <Button size="lg" fullWidth loading={busy} disabled={!selected || online === false || busy} onPress={next}>
            {t('pay.continue')}
          </Button>
        </>
      }
    >
      <Text variant="titleLg" accessibilityRole="header">
        {t('ch.title')}
      </Text>
      {summary?.lines.length ? (
        <ServiceBasket
          items={summary.lines.map((l) => ({ key: l.key, name: l.name, detail: l.detail, minutes: l.minutes, priceLabel: l.priceLabel }))}
          totalMinutes={summary.totalMinutes}
          totalLabel={summary.totalLabel}
          maxMinutes={180}
        />
      ) : null}
      {data.reason === 'notsure' || !items.length ? (
        <Text variant="body" tone="inkMuted">
          {t('ch.none')}
        </Text>
      ) : null}
      {data.reason === 'notexact' && deposit ? <Banner tone="info">{t('ch.notexact', { amount: money(deposit.amountCAD) })}</Banner> : null}
      {/* NF-22: say why (the API's CHOICE_NOT_OFFERED meaning); the choices have been read again. */}
      {failed === 'changed' ? <Banner tone="warning" title={t('ch.notOffered')} /> : null}
      {failed === 'failed' ? <Banner tone="danger" title={t('error.title')}>{t('error.body')}</Banner> : null}
      <View style={styles.list} accessibilityRole="radiogroup" accessibilityLabel={t('ch.title')}>
        {list.map((c) => {
          const on = c === selected;
          const copy = copyFor(c);
          return (
            <FocusPressable
              key={c.plan}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              accessibilityLabel={[c.highlighted ? t('ch.eyebrow') : null, copy.title, copy.amount, copy.sub].filter(Boolean).join(', ')}
              onPress={() => setPicked(c.plan)}
              style={[
                styles.card,
                { backgroundColor: c.highlighted ? colors.surfaceTint : colors.surface, borderColor: on ? colors.primary : colors.line, borderWidth: on ? 2 : 1 },
              ]}
            >
              <View style={[styles.radio, { borderColor: on ? colors.primary : colors.lineStrong, borderWidth: on ? 7 : 2 }]} />
              <View style={styles.flex}>
                {c.highlighted ? (
                  <Text variant="overline" tone="onTint">
                    {t('ch.eyebrow')}
                  </Text>
                ) : null}
                <View style={styles.head}>
                  <Text variant="headline" style={styles.flex}>
                    {copy.title}
                  </Text>
                  <Text variant="body" strong style={styles.tabular}>
                    {copy.amount}
                  </Text>
                </View>
                <Text variant="caption" tone="inkMuted">
                  {copy.sub}
                </Text>
              </View>
            </FocusPressable>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  tabular: { fontVariant: ['tabular-nums'] },
  list: { gap: space['3'] },
  card: { flexDirection: 'row', alignItems: 'flex-start', gap: space['3'], minHeight: 64, padding: space['4'], borderRadius: radius.lg },
  radio: { width: 22, height: 22, borderRadius: radius.full, marginTop: space['0-5'] },
  head: { flexDirection: 'row', alignItems: 'baseline', gap: space['2'] },
  policy: { flexDirection: 'row', alignItems: 'flex-start', gap: space['2'] },
});
