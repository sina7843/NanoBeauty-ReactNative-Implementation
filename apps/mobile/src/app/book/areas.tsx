import type { Service } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { Redirect, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AreaPicker, Badge, Banner, BookingStepper, Button, Screen, Skeleton, Text } from '../../components';
import { money } from '../../i18n/format';
import { PrepayNote, usePrepay, useSpendCredit } from '../../payments/prepay';
import { cents } from '../../payments/queries';
import { basket } from '../../booking/basket';
import { bookingSteps, inVisit } from '../../booking/summary';
import { ContentGate } from '../../content/ContentGate';
import { useCatalog } from '../../content/queries';
import { t } from '../../i18n';
import { OLD_LINK_HREF } from '../../navigation/routes';
import { useSettings } from '../../settings/useSettings';

/** `/book/areas?service=` — BKG-10 (some, none, max; women / men). Prices are the catalogue's, summed only. */
export default function ChooseAreas() {
  const { service } = useLocalSearchParams<{ service?: string }>();
  const catalog = useCatalog();
  return (
    <>
      {/* iOS back label "Service" (BKG-10 TopBar back-label; N-TRT-1). */}
      <Stack.Screen options={{ title: t('bkg.title'), headerBackTitle: t('bkg.step.service') }} />
      <ContentGate query={catalog} skeleton={<Skeleton lines={4} media={false} />}>
        {(data) => {
          const svc = data.services.find((s) => s.id === service && inVisit(s) && s.perArea && s.areas);
          // Unknown, non-area or no-longer-bookable treatment: same as any old link.
          return svc ? <Areas service={svc} /> : <Redirect href={OLD_LINK_HREF} />;
        }}
      </ContentGate>
    </>
  );
}

function Areas({ service }: { service: Service }) {
  const router = useRouter();
  const mode = useSettings().data?.data.settings.bookingMode ?? 'handoff';
  const areas = service.areas!;
  const existing = basket.get().find((i) => i.serviceId === service.id)?.areas;
  // Men's list empty (most imported treatments): one generic list, the women's set, no switch.
  const [set, setSet] = useState<'women' | 'men'>(areas.men.length ? (existing?.set ?? 'women') : 'women');
  const [names, setNames] = useState<string[]>(existing?.names ?? []);
  const max = areas.maxAreasPerVisit;

  // NANO-16: the multi-treatment path reaches the same deposit step (BKG-12 → PAY-01) before any Fresha link, so
  // with a deposit to pay this reads "Continue", and clinic credit that covers it is spent here on a tap (D-QA-51).
  const prepay = usePrepay();
  const spendCredit = useSpendCredit();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const toPay = mode === 'handoff' && (prepay.plan === 'deposit' || prepay.plan === 'credit');
  const credit = toPay && prepay.plan === 'credit';
  const amount = money(prepay.amountCAD);
  // F13 (BKG-10 shares BKG-01's bottom bar): a waiting e-Transfer → BKG-08 (gate none) or PAY-11 (gate confirm).
  const pending = mode === 'handoff' ? prepay.pending : null;

  const done = async () => {
    basket.setAreas(service.id, { set, names });
    if (credit) {
      const first = basket.get()[0]?.serviceId ?? service.id;
      setBusy(true);
      setFailed(false);
      try {
        await spendCredit(first);
      } catch {
        setFailed(true);
        return;
      } finally {
        setBusy(false);
      }
    }
    // Hand-off: straight on to Fresha (BKG-12 first time); in-app: the basket (BKG-11, NANO-09).
    router.push(pending ? pending.href : mode === 'handoff' ? '/book/how-it-works' : '/book/basket');
  };

  return (
    <Screen
      topInset={false}
      footer={
        <>
          {names.length > 0 && credit ? (
            <PrepayNote icon="wallet" sample={prepay.sample} credit={cents(prepay.creditCents)}>
              {t('bkg.prepay.credit', { credit: cents(prepay.creditCents) })}
            </PrepayNote>
          ) : names.length > 0 && pending ? (
            <PrepayNote icon="hourglass-medium">{pending.note}</PrepayNote>
          ) : names.length > 0 && toPay ? (
            <PrepayNote icon="lock">{basket.get().length > 1 ? t('bkg.prepay.several', { amount }) : t('bkg.prepay.deposit', { amount })}</PrepayNote>
          ) : null}
          <Button
            size="lg"
            fullWidth
            disabled={names.length === 0 || !prepay.ready}
            loading={busy}
            iconAfter={mode === 'handoff' && names.length > 0 && (!toPay || credit) && (!pending || pending.fresha) ? 'arrow-square-out' : undefined}
            onPress={done}
          >
            {names.length === 0 ? t('areas.chooseOne') : credit ? t('bkg.prepay.useCredit') : pending ? pending.label : mode === 'handoff' && !toPay ? t('bkg.continueFresha') : t('bkg.continue')}
          </Button>
        </>
      }
    >
      {failed ? (
        <Banner tone="danger" title={t('error.title')}>
          {t('error.body')}
        </Banner>
      ) : null}
      <BookingStepper steps={bookingSteps()} current={0} />
      <View style={styles.title}>
        <Text variant="titleMd" accessibilityRole="header" style={styles.flex}>
          {service.name}
        </Text>
        {service.sample ? <Badge tone="sample">{t('bkg.samplePrices')}</Badge> : null}
      </View>
      <AreaPicker
        areas={areas[set]}
        set={set}
        onSet={(next) => {
          setSet(next);
          setNames([]); // areas belong to one set
        }}
        selected={names}
        onToggle={(name) => setNames((prev) => (prev.includes(name) ? prev.filter((n) => n !== name) : prev.length < max ? [...prev, name] : prev))}
        max={max}
        showSet={areas.men.length > 0}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  title: { flexDirection: 'row', alignItems: 'center', gap: space['2'] },
});
