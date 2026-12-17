import { radius, space } from '@nano/design-tokens';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Redirect, Stack, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Badge, Banner, Button, ConsentRow, Icon, Screen, Text, type IconName } from '../../components';
import { money, moneyExact } from '../../i18n/format';
import { PrepayNote, orList, usePrepay, useSpendCredit } from '../../payments/prepay';
import { cents } from '../../payments/queries';
import { basket, useBasket } from '../../booking/basket';
import { bookableService, inVisit, summarize } from '../../booking/summary';
import { useCatalog } from '../../content/queries';
import { t } from '../../i18n';
import { useModalClose } from '../../navigation/modalClose';
import { useSettings } from '../../settings/useSettings';
import { useTheme } from '../../theme/ThemeProvider';

const DISMISSED_KEY = 'nano.booking.howItWorksDismissed';

/**
 * `/book/how-it-works` — BKG-12 (first, dontshow). Every hand-off entry point comes here; once dismissed it
 * steps straight through to BKG-08, so "first time only" lives in one place.
 */
export default function HowItWorks() {
  const router = useRouter();
  const { colors } = useTheme();
  const { service, notsure } = useLocalSearchParams<{ service?: string; notsure?: string }>();
  const [dismissed, setDismissed] = useState<boolean | null>(null);
  const [dontShow, setDontShow] = useState(false);
  const catalogQuery = useCatalog();
  const catalog = catalogQuery.data?.data;
  const items = useBasket();
  const close = useModalClose();
  const prepay = usePrepay();
  const settings = useSettings().data?.data.settings;
  const spendCredit = useSpendCredit();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  // NG-BV-1: only a live treatment enters the basket (a hidden one would make Fresha's hand-off fail).
  const adding = !!catalog && !!bookableService(catalog, service) && !items.some((i) => i.serviceId === service);

  useEffect(() => {
    AsyncStorage.getItem(DISMISSED_KEY)
      .then((v) => setDismissed(v === '1'))
      .catch(() => setDismissed(false));
  }, []);
  useEffect(() => {
    if (adding) basket.ensure(service!);
    // Lines that stopped being bookable leave the basket.
    else if (catalog) basket.keepOnly(catalog.services.filter(inVisit).map((s) => s.id));
  }, [adding, service, catalog]);

  if (dismissed === null || catalogQuery.isPending || adding || !prepay.ready) return null;
  // Without a catalogue (offline, no saved copy) the hand-off screen still guards the post.
  const summary = catalog ? summarize(items, catalog, null) : null;
  // A treatment was asked for but nothing bookable is left: the picker (BKG-01), never a hand-off that can only fail.
  // (Open Fresha and a professional's page come here with an empty basket on purpose.)
  if (summary && (service || items.length) && !summary.lines.length) return <Redirect href="/book/service" />;
  // A per-area (laser) treatment always goes through BKG-10 first.
  if (summary?.needsAreas) return <Redirect href={{ pathname: '/book/areas', params: { service: summary.needsAreas.id } }} />;

  // NANO-16 route (unchanged order): PAY-01 when a deposit is needed; BKG-08 when credit covered it, it's already paid
  // or prepay is off; PAY-11 while an e-Transfer waits for the clinic (BKG-08 itself when the gate is `none`).
  const { plan } = prepay;
  const toPay = plan === 'deposit' || plan === 'credit';
  // NANO-17: PAY-12 prices the basket (an empty one is "Not sure yet", reached only from BKG-01's link). An empty basket
  // from anywhere else (Open Fresha, a professional's page) picks a treatment first.
  const first = summary?.lines[0]?.key ?? items[0]?.serviceId;
  if (toPay && !first && notsure !== '1') return <Redirect href="/book/service" />;
  const payHref: Href = notsure === '1' ? { pathname: '/pay/choose', params: { notsure: '1' } } : '/pay/choose';
  const dest: Href = plan === 'deposit' ? payHref : plan === 'pending' && prepay.gate === 'confirm' ? '/pay/etransfer/status' : '/book/fresha';
  // Spending clinic credit always takes a tap, so the credit step shows even when "don't show again" is set. A waiting
  // e-Transfer has nothing left to explain here (F13: BKG-01 already says what happens next).
  if ((dismissed && plan !== 'credit') || plan === 'pending') return <Redirect href={dest} />;

  const next = async () => {
    if (dontShow) await AsyncStorage.setItem(DISMISSED_KEY, '1').catch(() => undefined);
    if (plan !== 'credit') return router.push(dest);
    setBusy(true);
    setFailed(false);
    try {
      // Covered → BKG-08. Refused (not enough credit, prepay off, already paid) → PAY-01, which re-checks with the
      // server and sends prepay-off / already-paid on to BKG-08.
      router.push((await spendCredit(items)) ? '/book/fresha' : payHref);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const ps = settings?.prepay;
  const amount = money(prepay.amountCAD);
  const credit = plan === 'credit' || prepay.paidFromCredit;
  // Step 1 with something to pay (NANO-17): the ways to pay that are switched on, from settings (the API re-checks).
  const payList = (): string => {
    const g = settings?.paymentMethods;
    const depositBy = [
      ...(ps?.etransfer.enabled && ps.etransfer.email?.trim() ? [t('pay.method.etransfer')] : []),
      ...(g?.card && ps?.methods.card ? [t('how.deposit.card')] : []),
      ...(ps?.methods.wallets && (g?.applePay || g?.googlePay) ? [t('pay.method.apple_pay'), t('pay.method.google_pay')] : []),
    ];
    const providers = [...(ps?.financing?.klarna && g?.klarna ? [t('pay.method.klarna')] : []), ...(ps?.financing?.affirm && g?.affirm ? [t('pay.method.affirm')] : [])];
    const parts = [
      depositBy.length ? t('how.pay.deposit', { amount, methods: orList(depositBy) }) : t('how.pay.depositPlain', { amount }),
      // NF-80 (D-QA-74): on "Not sure yet" PAY-12 offers only the deposit, so step 1 names only the deposit.
      ...(notsure === '1' ? [] : [
        ...(ps?.payInFull?.enabled ? [t('how.pay.full')] : []),
        ...(ps?.financing?.enabled && providers.length ? [t('how.pay.over', { providers: orList(providers) })] : []),
      ]),
    ];
    return parts.length > 2 ? t('how.pay.or', { list: parts.slice(0, -1).join(', '), last: parts[parts.length - 1]! }) : orList(parts);
  };
  // NF-79 (D-QA-73): with an unbooked prepayment, step 1 says what was paid instead of asking how to pay.
  const paidDep = plan === 'paid' ? prepay.status.data?.deposit : undefined;
  const paidBody = (): string => {
    const value = moneyExact(paidDep?.amountCAD ?? prepay.amountCAD);
    if (paidDep?.plan === 'financed') {
      const provider = paidDep.method === 'affirm' ? t('pay.method.affirm') : t('pay.method.klarna');
      return t('how.paid.step1.financed', { amount: value, provider });
    }
    return t(paidDep?.plan === 'full' ? 'how.paid.step1.full' : 'how.paid.step1.deposit', { amount: value });
  };
  const steps: { icon: IconName; title: string; body: string }[] =
    plan === 'off'
      ? [
          { icon: 'compass', title: t('how.step1.title'), body: t('how.step1.body') },
          { icon: 'arrow-square-out', title: t('how.step2.title'), body: t('how.step2.body') },
          { icon: 'calendar-check', title: t('how.step3.title'), body: t('how.step3.body') },
        ]
      : credit
        ? [
            // F12 (BKG-12 `prepay=credit`; before the tap it says what the tap does).
            { icon: 'wallet', title: t('how.credit.step1.title', { amount }), body: t(plan === 'credit' ? 'how.credit.step1.bodyBefore' : 'how.credit.step1.body', { amount }) },
            { icon: 'arrow-square-out', title: t('how.deposit.step2.title'), body: t('how.deposit.step2.body') },
            { icon: 'receipt', title: t('how.deposit.step3.title'), body: t('how.deposit.step3.body') },
          ]
        : [
            plan === 'paid'
              ? { icon: 'wallet', title: t('how.paid.step1.title'), body: paidBody() }
              : { icon: 'wallet', title: t('how.pay.step1.title'), body: t('how.pay.step1.body', { list: payList() }) },
            { icon: 'arrow-square-out', title: t('how.deposit.step2.title'), body: t('how.pay.step2.body') },
            { icon: 'receipt', title: t('how.pay.step3.title'), body: t('how.pay.step3.body') },
          ];

  return (
    <>
      {/* R4-BKG-4: pushed inside the booking modal the back reads "Back". */}
      <Stack.Screen options={{ title: t('bkg.title'), headerBackTitle: t('common.back'), ...close }} />
      <Screen
        topInset={false}
        footer={
          <>
            {plan === 'credit' ? (
              <PrepayNote icon="wallet" sample={prepay.sample} credit={cents(prepay.creditCents)}>
                {t('bkg.prepay.credit', { credit: cents(prepay.creditCents) })}
              </PrepayNote>
            ) : null}
            <Button size="lg" fullWidth loading={busy} onPress={next}>
              {plan === 'credit' ? t('bkg.prepay.useCredit') : t('bkg.continue')}
            </Button>
          </>
        }
      >
        {failed ? (
          <Banner tone="danger" title={t('error.title')}>
            {t('error.body')}
          </Banner>
        ) : null}
        <Text variant="titleLg" accessibilityRole="header">
          {t('how.title')}
        </Text>
        <Text variant="body" tone="inkMuted">
          {t('how.body')}
        </Text>
        <View style={styles.steps}>
          {steps.map(({ icon, title, body }) => (
            <View key={title} style={styles.step} accessible>
              <View style={[styles.stepIcon, { backgroundColor: colors.surfaceTint }]}>
                <Icon name={icon} size={20} tone="onTint" />
              </View>
              <View style={styles.stepText}>
                <Text variant="headline">{title}</Text>
                <Text variant="body" tone="inkMuted">
                  {body}
                </Text>
              </View>
            </View>
          ))}
        </View>
        {plan === 'off' ? <Badge tone="sample">{t('how.assumption')}</Badge> : null}
        {/* BKG-12: the ConsentRow checkbox, with no Optional tag. */}
        <ConsentRow label={t('how.dontShow')} checked={dontShow} onChange={setDontShow} tag={false} />
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  steps: { gap: space['4'] },
  step: { flexDirection: 'row', alignItems: 'flex-start', gap: 14 },
  stepIcon: { width: 40, height: 40, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  stepText: { flex: 1, gap: 2 },
});
