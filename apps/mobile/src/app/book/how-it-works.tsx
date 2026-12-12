import { radius, space } from '@nano/design-tokens';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Redirect, Stack, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Badge, Banner, Button, ConsentRow, Icon, Screen, Text, type IconName } from '../../components';
import { money } from '../../i18n/format';
import { PrepayNote, depositMethodNames, orList, usePrepay, useSpendCredit } from '../../payments/prepay';
import { cents } from '../../payments/queries';
import { basket, useBasket } from '../../booking/basket';
import { bookableService, summarize } from '../../booking/summary';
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
  const { service } = useLocalSearchParams<{ service?: string }>();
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
    else if (catalog) basket.keepOnly(catalog.services.filter((s) => s.status === 'live').map((s) => s.id));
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
  // One deposit covers the visit; it is recorded against the first treatment.
  const first = summary?.lines[0]?.key ?? items[0]?.serviceId;
  // A deposit is for a treatment: an empty basket (Open Fresha, a professional's page) picks one first.
  if (toPay && !first) return <Redirect href="/book/service" />;
  const payHref: Href = { pathname: '/pay/method', params: { service: first! } };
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
      router.push((await spendCredit(first!)) ? '/book/fresha' : payHref);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  type StepKey = 'how.step1' | 'how.step2' | 'how.step3' | 'how.deposit.step1' | 'how.deposit.step2' | 'how.deposit.step3';
  const deposit = plan !== 'off';
  const steps: readonly (readonly [StepKey, IconName])[] = deposit
    ? [
        ['how.deposit.step1', 'wallet'],
        ['how.deposit.step2', 'arrow-square-out'],
        ['how.deposit.step3', 'receipt'],
      ]
    : [
        ['how.step1', 'compass'],
        ['how.step2', 'arrow-square-out'],
        ['how.step3', 'calendar-check'],
      ];
  const amount = money(prepay.amountCAD);
  // Step 1: F12 credit (board BKG-12 `prepay=credit`; before the tap it says what the tap does), else the deposit with
  // only the ways to pay that are switched on (F16, D-QA-57).
  const methods = settings?.prepay ? depositMethodNames(settings, prepay.amountCAD) : [];
  const step1 =
    plan === 'credit' || prepay.paidFromCredit
      ? { title: t('how.credit.step1.title', { amount }), body: t(plan === 'credit' ? 'how.credit.step1.bodyBefore' : 'how.credit.step1.body', { amount }) }
      : { title: t('how.deposit.step1.title', { amount }), body: methods.length ? t('how.deposit.step1.body', { methods: orList(methods) }) : t('how.deposit.step1.bodyNone') };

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
          {steps.map(([key, icon]) => (
            <View key={key} style={styles.step} accessible>
              <View style={[styles.stepIcon, { backgroundColor: colors.surfaceTint }]}>
                <Icon name={icon} size={20} tone="onTint" />
              </View>
              <View style={styles.stepText}>
                <Text variant="headline">{key === 'how.deposit.step1' ? step1.title : t(`${key}.title`, { amount })}</Text>
                <Text variant="body" tone="inkMuted">
                  {key === 'how.deposit.step1' ? step1.body : t(`${key}.body`)}
                </Text>
              </View>
            </View>
          ))}
        </View>
        <Badge tone="sample">{deposit ? t('how.deposit.sample') : t('how.assumption')}</Badge>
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
