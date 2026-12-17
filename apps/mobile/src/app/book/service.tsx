import type { Catalog } from '@nano/contracts';
import { radius, space } from '@nano/design-tokens';
import { Stack, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Banner, BookingStepper, Button, Icon, Screen, SearchField, ServiceBasket, Skeleton, Text } from '../../components';
import { FocusPressable } from '../../components/press';
import { basket, useBasket } from '../../booking/basket';
import { bookableService, bookingSteps, inVisit, MAX_VISIT_MINUTES, priceLabel, summarize } from '../../booking/summary';
import { ContentGate } from '../../content/ContentGate';
import { useCatalog, useHomeContent } from '../../content/queries';
import { t } from '../../i18n';
import { HeaderBack } from '../../navigation/HeaderBack';
import { useSettings } from '../../settings/useSettings';
import { useTheme } from '../../theme/ThemeProvider';
import { analytics } from '../../lib/analytics';
import { money } from '../../i18n/format';
import { PrepayNote, usePrepay, useSpendCredit } from '../../payments/prepay';
import { cents } from '../../payments/queries';

/**
 * `/book/service` — BKG-01. Pick one or more live treatments for one visit (BOOK 17); laser goes to BKG-10 for
 * areas first. In hand-off mode the time, deposit and final basket are Fresha's (BOOK 15).
 */
export default function BookService() {
  const router = useRouter();
  const { service } = useLocalSearchParams<{ service?: string }>();
  const items = useBasket();
  const catalog = useCatalog();
  const settings = useSettings().data?.data.settings;
  const consultation = settings?.consultation.priceCAD ?? null;
  const credited = settings?.consultation.credited ?? false;
  const [query, setQuery] = useState('');
  const mode = settings?.bookingMode ?? 'handoff';

  // NG-BV-1: a link to a treatment that isn't live (hidden, archived) leaves the basket as it is.
  const wanted = bookableService(catalog.data?.data, service)?.id;
  useEffect(() => {
    if (wanted) basket.ensure(wanted);
  }, [wanted]);

  const summary = catalog.data ? summarize(items, catalog.data.data, consultation) : null;
  const several = (summary?.lines.length ?? 0) >= 2;
  // NANO-16 (D-QA-43): with pay before booking, the deposit line sits above "Continue"; clinic credit ≥ deposit
  // pays it ("Use credit and continue", D-QA-51). Off, already paid or a waiting e-Transfer: today's button.
  const prepay = usePrepay();
  const spendCredit = useSpendCredit();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const toPay = mode === 'handoff' && (prepay.plan === 'deposit' || prepay.plan === 'credit');
  const credit = toPay && prepay.plan === 'credit';
  const spendNow = credit && !summary?.needsAreas;
  const amount = money(prepay.amountCAD);
  // F13 (BKG-01 `prepay=pending`): an e-Transfer the clinic hasn't confirmed; the gate decides the note and button.
  const pending = mode === 'handoff' && !summary?.needsAreas ? prepay.pending : null;
  const next = (): Href =>
    summary?.needsAreas
      ? { pathname: '/book/areas', params: { service: summary.needsAreas.id } }
      : pending
        ? pending.href
        : mode === 'handoff'
        ? '/book/how-it-works'
        : '/book/professional';
  const label = summary?.needsAreas
    ? t('trt.chooseAreasCta')
    : spendNow
      ? t('bkg.prepay.useCredit')
      : pending
        ? pending.label
        : mode === 'handoff' && !toPay
        ? t('bkg.continueFresha')
        : t('bkg.continue');
  const onContinue = async () => {
    analytics.track('booking_started', { entry_point: service ? 'treatment' : 'book', service_count: summary?.lines.length ?? 0, mode });
    analytics.track('booking_step_completed', { step: 'service', mode });
    if (spendNow && items.length) {
      // One deposit covers the visit; the server records it against the basket.
      setBusy(true);
      setFailed(false);
      try {
        await spendCredit(items);
      } catch {
        setFailed(true);
        return;
      } finally {
        setBusy(false);
      }
    }
    router.push(next());
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: t('bkg.title'),
          // BKG-01 opens the booking modal: Close leaves it (back label "Close" on the board).
          headerLeft: () => <HeaderBack label={t('common.close')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))} />,
        }}
      />
      <Screen
        topInset={false}
        footer={
          <>
            {credit ? (
              <PrepayNote icon="wallet" sample={prepay.sample} credit={cents(prepay.creditCents)}>
                {t('bkg.prepay.credit', { credit: cents(prepay.creditCents) })}
              </PrepayNote>
            ) : pending ? (
              <PrepayNote icon="hourglass-medium">{pending.note}</PrepayNote>
            ) : toPay ? (
              <PrepayNote icon="lock">{t('bkg.prepay.next')}</PrepayNote>
            ) : null}
            <Button
              size="lg"
              fullWidth
              iconAfter={mode === 'handoff' && !summary?.needsAreas && (!toPay || spendNow) && (!pending || pending.fresha) ? 'arrow-square-out' : undefined}
              // NF-72: "See e-Transfer status" only opens PAY-11, so it doesn't need a treatment picked.
              disabled={pending && !pending.fresha ? false : !summary?.lines.length || summary.tooLong || !prepay.ready}
              loading={busy}
              onPress={onContinue}
            >
              {label}
            </Button>
          </>
        }
      >
        <BookingStepper steps={bookingSteps()} current={0} />
        {failed ? (
          <Banner tone="danger" title={t('error.title')}>
            {t('error.body')}
          </Banner>
        ) : null}
        <SearchField value={query} onChangeText={setQuery} placeholder={t('bkg.search')} />
        {/* BKG-01 one: the hint and the browse link; several: the compact basket instead (no remove buttons; untick above). */}
        {several ? null : (
          <Text variant="caption" tone="inkMuted">
            {t('bkg.pickHint')}
          </Text>
        )}
        <ContentGate query={catalog} skeleton={<Skeleton lines={4} media={false} />}>
          {(data) => <Picker catalog={data} consultation={consultation} credited={credited} query={query} browse={!several} notSure={mode === 'handoff' && prepay.plan === 'deposit' ? amount : null} />}
        </ContentGate>
        {several && summary ? (
          <ServiceBasket
            items={summary.lines.map((l) => ({ key: l.key, name: l.name, detail: l.detail, minutes: l.minutes, priceLabel: l.priceLabel }))}
            totalMinutes={summary.totalMinutes}
            totalLabel={summary.totalLabel}
            maxMinutes={MAX_VISIT_MINUTES}
          />
        ) : null}
      </Screen>
    </>
  );
}

function Picker({ catalog, consultation, credited, query, browse, notSure }: { catalog: Catalog; consultation: number | null; credited: boolean; query: string; browse: boolean; notSure: string | null }) {
  const router = useRouter();
  const { colors } = useTheme();
  const items = useBasket();
  const q = query.trim().toLowerCase();
  // NF-14 (D-QA-76): without a search the short list is the STF-34 Popular treatments (4 rows, as on the board) plus
  // anything already picked; search finds the rest. No Popular list (none chosen, Home not loaded): every treatment.
  const featured = useHomeContent().data?.data.featured ?? [];
  const popular = featured.map((f) => f.id).filter((id) => catalog.services.some((s) => s.id === id && inVisit(s))).slice(0, POPULAR_ROWS);
  const short = !q && popular.length > 0;
  // Picked treatments stay listed while searching so they can still be unticked. Call-or-text ones never (D-QA-71).
  const picked = (id: string) => items.some((it) => it.serviceId === id);
  const live = short
    ? [
        ...popular.map((id) => catalog.services.find((s) => s.id === id)!),
        ...catalog.services.filter((s) => inVisit(s) && picked(s.id) && !popular.includes(s.id)),
      ]
    : catalog.services.filter((s) => inVisit(s) && (!q || picked(s.id) || [s.name, ...s.aliases].some((n) => n.toLowerCase().includes(q))));
  return (
    // BKG-01: "Treatments for this visit" is the group's screen-reader legend only (fieldset legend .nb-sr).
    <View style={styles.group} accessibilityLabel={t('bkg.legend')}>
      {/* N-BKG-7: a search that matches nothing says so instead of leaving an empty box. */}
      {!live.length && q ? (
        <Text variant="caption" tone="inkMuted">
          {t('bkg.noMatch', { q: query.trim() })}
        </Text>
      ) : (
      <View style={[styles.box, { backgroundColor: colors.surface, borderColor: colors.line }]}>
        {live.map((s, i) => {
          const on = items.some((it) => it.serviceId === s.id);
          const sub = s.perArea
            ? t('bkg.chooseAreasNext')
            : s.price.kind === 'consultation' && credited
              ? [s.durationLabel, t('bkg.credited')].filter(Boolean).join(' · ')
              : s.durationLabel;
          return (
            <FocusPressable
              key={s.id}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              accessibilityLabel={[s.name, sub, priceLabel(s.price, consultation)].filter(Boolean).join(', ')}
              onPress={() => basket.toggle(s.id)}
              android_ripple={{ color: colors.surfacePressed }}
              style={[styles.row, i > 0 && { borderTopWidth: 1, borderTopColor: colors.line }]}
            >
              <View style={styles.flex}>
                <Text variant="body" strong>
                  {s.name}
                </Text>
                {sub ? (
                  <Text variant="caption" tone="inkMuted">
                    {sub}
                  </Text>
                ) : null}
              </View>
              <Text variant="caption" tone="inkMuted" style={styles.tabular}>
                {priceLabel(s.price, consultation)}
              </Text>
              {/* Right-hand circular check (BKG-01). */}
              <View style={[styles.check, on ? { backgroundColor: colors.primary, borderColor: colors.primary } : { borderColor: colors.lineStrong }]}>
                {on ? <Icon name="check" size={16} color={colors.onPrimary} /> : null}
              </View>
            </FocusPressable>
          );
        })}
      </View>
      )}
      {/* BKG-01 one: a plain primary label link (no caret) below the list; NANO-17: no Sample prices badge. */}
      {browse ? (
        <View style={styles.legend}>
          <FocusPressable accessibilityRole="link" hitSlop={12} onPress={() => router.push('/treatments')} style={styles.browse}>
            <Text variant="label" tone="primary">
              {t('bkg.browseAll')}
            </Text>
          </FocusPressable>
        </View>
      ) : null}
      {/* "Not sure yet?": a deposit holds the visit with no treatment chosen (PAY-12 with an empty basket). */}
      {browse && notSure ? (
        <FocusPressable accessibilityRole="link" hitSlop={12} onPress={() => router.push({ pathname: '/book/how-it-works', params: { notsure: '1' } })} style={styles.browse}>
          <Text variant="label" tone="primary">
            {t('bkg.notSure', { amount: notSure })}
          </Text>
        </FocusPressable>
      ) : null}
    </View>
  );
}

/** BKG-01 c00: the board's short list is four rows. */
const POPULAR_ROWS = 4;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  tabular: { fontVariant: ['tabular-nums'] },
  group: { gap: space['2'] },
  legend: { flexDirection: 'row', alignItems: 'center', gap: space['2'] },
  box: { borderRadius: radius.md, borderWidth: 1, overflow: 'hidden' },
  browse: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
  check: { width: 26, height: 26, borderRadius: radius.full, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space['3'], minHeight: 64, paddingHorizontal: space['4'], paddingVertical: space['3'] },
});
