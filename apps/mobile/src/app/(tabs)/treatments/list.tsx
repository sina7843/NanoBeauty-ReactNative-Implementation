import type { Catalog } from '@nano/contracts';
import { opacity, radius, space } from '@nano/design-tokens';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState, type ReactNode } from 'react';
import { Animated, Modal, PanResponder, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Button, Chip, EmptyState, Reveal, Screen, SegmentedControl, ServiceCard, Sheet, Skeleton, Text } from '../../../components';
import { activeFilterCount, EMPTY_FILTERS, emptyCause, filterServices, type DurationFilter, type Filters, type PriceGroup } from '../../../catalog/search';
import { ContentGate } from '../../../content/ContentGate';
import { useCatalog } from '../../../content/queries';
import { t } from '../../../i18n';
import { knownName } from '../../../i18n/format';
import { useReducedMotion } from '../../../theme/motion';
import { useTheme } from '../../../theme/ThemeProvider';

const PRICE_OPTIONS: [PriceGroup, 'filters.fixed' | 'filters.range' | 'filters.consult'][] = [
  ['fixed', 'filters.fixed'],
  ['range', 'filters.range'],
  ['consultation', 'filters.consult'],
];
const DURATIONS: [DurationFilter, 'filters.any' | 'filters.under60' | 'filters.over60'][] = [
  ['any', 'filters.any'],
  ['under60', 'filters.under60'],
  ['over60', 'filters.over60'],
];

const entryFilters = (concern: string | undefined): Filters => ({ ...EMPTY_FILTERS, concerns: concern ? [concern] : [] });

/** TRT-02 list (loaded, loading, empty) with TRT-03 filters (DISC 05). */
export default function TreatmentList() {
  const router = useRouter();
  const { category, concern } = useLocalSearchParams<{ category?: string; concern?: string }>();
  const catalog = useCatalog();
  // FE-5: the entry concern is an ordinary, removable concern filter (shown selected in TRT-03).
  const [filters, setFilters] = useState<Filters>(() => entryFilters(concern));
  const [sheet, setSheet] = useState(false);
  const data = catalog.data?.data;
  const shownConcern = filters.concerns.length === 1 ? filters.concerns[0] : undefined;
  const title = data
    ? (data.categories.find((c) => c.id === category)?.name ?? data.concerns.find((c) => c.id === shownConcern)?.name ?? t('tab.treatments'))
    : '';
  const base = useMemo(() => ({ ...filters, category }), [filters, category]);
  const results = useMemo(() => (data ? filterServices(data.services, base) : []), [data, base]);
  const count = (n: number) => (n === 1 ? t('trt.count.one') : t('trt.count.many', { count: n }));
  const active = activeFilterCount(filters);

  return (
    <>
      <Stack.Screen options={{ title, headerBackTitle: t('tab.treatments') }} />
      <Screen
        topInset={false}
        tabbed
        gap={10}
        fab={
          <Button icon="calendar-plus" onPress={() => router.push('/book/service')}>
            {t('home.bookShort')}
          </Button>
        }
      >
        <View style={styles.bar}>
          <Chip icon="sliders-horizontal" count={active || undefined} onPress={() => setSheet(true)}>
            {t('trt.filters')}
          </Chip>
          <Text variant="caption" tone="inkMuted" accessibilityLiveRegion="polite">
            {data ? count(results.length) : t('common.loading')}
          </Text>
        </View>
        <ContentGate query={catalog} skeleton={<><Skeleton lines={2} /><Skeleton lines={2} /></>}>
          {(c) =>
            results.length === 0 && emptyCause(c, category, filters) === 'scope' ? (
              // FE-4: the list itself has nothing (e.g. a category with no services yet); clearing filters wouldn't help.
              <EmptyState
                icon="compass"
                title={t('trt.emptyScope.title')}
                actions={
                  <Button variant="secondary" fullWidth onPress={() => router.dismissTo('/treatments')}>
                    {t('trt.seeAll')}
                  </Button>
                }
              >
                {t('trt.emptyScope.body')}
              </EmptyState>
            ) : results.length === 0 ? (
              <EmptyState
                icon="sliders-horizontal"
                title={t('trt.empty.title')}
                actions={
                  <Button variant="secondary" fullWidth onPress={() => setFilters({ ...EMPTY_FILTERS })}>
                    {t('trt.clearFilters')}
                  </Button>
                }
              >
                {emptyBody(c, filters)}
              </EmptyState>
            ) : (
              // MOT-01: the filtered list fades in with an 8 pt rise over duration-state (Reduce Motion: 80 ms fade).
              <Reveal key={JSON.stringify(base)} speed="state" style={styles.list}>
                {results.map((s) => (
                  <ServiceCard
                    key={s.id}
                    name={s.name}
                    category={c.categories.find((x) => x.id === s.categoryId)?.name}
                    duration={s.durationLabel}
                    price={s.price}
                    priceText={s.bookVia === 'contact' ? t('service.freeContact') : undefined}
                    consultation={s.price.kind === 'consultation'}
                    photo={s.photo}
                    photoRatio="5 / 2"
                    onPress={() => router.push({ pathname: '/treatments/[id]', params: { id: s.id } })}
                  />
                ))}
              </Reveal>
            )
          }
        </ContentGate>
      </Screen>
      {data ? (
        <FilterSheet
          visible={sheet}
          catalog={data}
          value={filters}
          category={category}
          onApply={(next) => {
            setFilters(next);
            setSheet(false);
          }}
          onClose={() => setSheet(false)}
        />
      ) : null}
    </>
  );
}

/** TRT-02 empty body: "Try removing a filter. Loose skin and fixed price together match nothing yet." (names the filters in use). */
function emptyBody(c: Catalog, f: Filters) {
  const names = [
    ...f.concerns.map((id) => c.concerns.find((x) => x.id === id)?.name),
    ...f.prices.map((g) => t(PRICE_OPTIONS.find(([p]) => p === g)![1]).toLowerCase()),
    f.duration === 'any' ? undefined : t(DURATIONS.find(([d]) => d === f.duration)![1]).toLowerCase(),
    ...f.professionals.map((id) => knownName(c.professionals.find((p) => p.id === id)?.name ?? '')),
  ].filter((n): n is string => !!n);
  if (names.length < 2) return t('trt.empty.body');
  const list = `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
  return `${t('trt.empty.body')} ${t('trt.empty.together', { list: list.charAt(0).toUpperCase() + list.slice(1) })}`;
}

/** A drag of this many points down the grabber / title closes the sheet. */
const DRAG_CLOSE = 80;

/**
 * TRT-03 — the board's Sheet anchored to the bottom over the `scrim`, sized to its content (R5-TRT-2), on iOS and Android
 * alike (as STF-05's menu, R4-STF-2). Closes with the Close button, a tap on the scrim, a drag down from the grabber, or
 * Android (predictive) Back. The chip groups scroll when they don't fit; the two buttons stay in view.
 */
function FilterSheet({
  visible,
  catalog,
  value,
  category,
  onApply,
  onClose,
}: {
  visible: boolean;
  catalog: Catalog;
  value: Filters;
  category?: string;
  onApply: (f: Filters) => void;
  onClose: () => void;
}) {
  const { colors, elevation } = useTheme();
  const reduced = useReducedMotion();
  const [draft, setDraft] = useState(value);
  const [drag] = useState(() => new Animated.Value(0));
  // Re-created only on a re-render; a drag only moves the Animated value, so it never re-renders mid-gesture.
  const pan = useMemo(
    () =>
      PanResponder.create({
      onMoveShouldSetPanResponder: (_e, g) => g.dy > 8 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderMove: (_e, g) => drag.setValue(Math.max(0, g.dy)),
      onPanResponderRelease: (_e, g) => {
        if (g.dy > DRAG_CLOSE) onClose();
        else if (reduced) drag.setValue(0);
        else Animated.spring(drag, { toValue: 0, useNativeDriver: true }).start();
      },
      onPanResponderTerminate: () => drag.setValue(0),
    }),
    [drag, onClose, reduced],
  );
  const toggle = <K extends 'concerns' | 'prices' | 'professionals'>(key: K, item: Filters[K][number]) =>
    setDraft((d) => ({ ...d, [key]: (d[key] as string[]).includes(item) ? (d[key] as string[]).filter((x) => x !== item) : [...(d[key] as string[]), item] }));
  const preview = filterServices(catalog.services, { ...draft, category }).length;
  const usedPros = catalog.professionals.filter((p) => catalog.services.some((s) => s.professionals.includes(p.id)));
  return (
    <Modal
      visible={visible}
      transparent
      animationType={reduced ? 'fade' : 'slide'}
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
      onShow={() => {
        drag.setValue(0);
        setDraft(value);
      }}
    >
      <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]} accessibilityRole="button" accessibilityLabel={t('common.close')} onPress={onClose} />
      <View style={styles.bottom} pointerEvents="box-none">
        <Animated.View
          testID="filter-sheet"
          accessibilityViewIsModal
          style={[styles.drawn, { backgroundColor: colors.surfaceRaised, transform: [{ translateY: drag }] }, elevation.overlay]}
          {...pan.panHandlers}
        >
          <View style={[styles.grabber, { backgroundColor: colors.lineStrong }]} />
          <Sheet
            title={t('trt.filters')}
            onClose={onClose}
            actions={
              <>
                <Button fullWidth onPress={() => onApply(draft)}>
                  {preview === 1 ? t('filters.showOne') : t('filters.show', { count: preview })}
                </Button>
                <Button variant="tertiary" fullWidth onPress={() => setDraft({ ...EMPTY_FILTERS })}>
                  {t('filters.clearAll')}
                </Button>
              </>
            }
          >
            <ScrollView style={styles.groups} contentContainerStyle={styles.groupsBody} bounces={false}>
              <FilterGroup label={t('filters.concern')}>
                {catalog.concerns.map((c) => (
                  <Chip key={c.id} selected={draft.concerns.includes(c.id)} onPress={() => toggle('concerns', c.id)}>
                    {c.name}
                  </Chip>
                ))}
              </FilterGroup>
              <FilterGroup label={t('filters.price')}>
                {PRICE_OPTIONS.map(([group, label]) => (
                  <Chip key={group} selected={draft.prices.includes(group)} onPress={() => toggle('prices', group)}>
                    {t(label)}
                  </Chip>
                ))}
              </FilterGroup>
              <View style={styles.group}>
                <Text variant="overline" tone="inkMuted">
                  {t('filters.duration')}
                </Text>
                <SegmentedControl
                  label={t('filters.duration')}
                  options={DURATIONS.map(([, label]) => t(label))}
                  value={t(DURATIONS.find(([d]) => d === draft.duration)![1])}
                  onChange={(v) => setDraft((d) => ({ ...d, duration: DURATIONS.find(([, label]) => t(label) === v)![0] }))}
                />
              </View>
              {usedPros.length ? (
                <FilterGroup label={t('filters.professional')}>
                  {usedPros.map((p) => (
                    <Chip key={p.id} selected={draft.professionals.includes(p.id)} onPress={() => toggle('professionals', p.id)}>
                      {knownName(p.name)}
                    </Chip>
                  ))}
                </FilterGroup>
              ) : null}
            </ScrollView>
          </Sheet>
        </Animated.View>
      </View>
    </Modal>
  );
}

function FilterGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.group} accessibilityLabel={label}>
      <Text variant="overline" tone="inkMuted">
        {label}
      </Text>
      <View style={styles.chips}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 10 },
  flex: { flex: 1 },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space['2'] },
  bottom: { flex: 1, justifyContent: 'flex-end' },
  // `.nb-sheet`: radius-xl top corners, shadow-overlay; grabber 40×5 line-strong at 50 % (padding-top space-2).
  drawn: { maxHeight: '90%', borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: radius.full, opacity: opacity.grabber, marginTop: space['2'] },
  groups: { flexGrow: 0 },
  groupsBody: { gap: space['5'], paddingBottom: space['2'] },
  group: { gap: space['2'] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space['2'] },
});
