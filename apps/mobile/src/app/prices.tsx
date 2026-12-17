import { space } from '@nano/design-tokens';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, Chip, EmptyState, Icon, Screen, Skeleton, Text } from '../components';
import { PACKAGES_TAB, priceRows, priceTabs, type PriceRow } from '../catalog/prices';
import { ContentGate } from '../content/ContentGate';
import { useCatalog, usePackages } from '../content/queries';
import { t } from '../i18n';
import { useSettings } from '../settings/useSettings';
import { FocusPressable } from '../components/press';
import { useTheme } from '../theme/ThemeProvider';

/**
 * `/prices` — PRC-01 (design v1.4): every live price by category and the packages, with option rows, and a sticky
 * "Book a visit". `?cat=packages` opens the packages tab (HOM-01 "Packages" tile). Works offline from the saved catalogue.
 */
export default function Prices() {
  const router = useRouter();
  const { cat } = useLocalSearchParams<{ cat?: string }>();
  const catalog = useCatalog();
  const packages = usePackages().data?.data ?? [];
  const settings = useSettings().data?.data.settings;
  const consultation = settings ? settings.consultation.priceCAD : null;
  const [picked, setPicked] = useState<string | null>(cat ?? null);
  return (
    <>
      <Stack.Screen options={{ title: t('prc.title') }} />
      <Screen
        topInset={false}
        footer={
          <Button size="lg" icon="calendar-plus" fullWidth onPress={() => router.push('/book/service')}>
            {t('prc.book')}
          </Button>
        }
      >
        <Text variant="caption" tone="inkMuted">
          {t('prc.intro')}
        </Text>
        <ContentGate query={catalog} skeleton={<Skeleton lines={6} media={false} />}>
          {(data) => {
            const tabs = priceTabs(data, packages);
            if (!tabs.length) return <EmptyState icon="receipt" title={t('prc.empty.title')}>{t('prc.empty.body')}</EmptyState>;
            const tab = tabs.find((x) => x.id === picked)?.id ?? tabs[0]!.id;
            return (
              <View style={styles.body}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail} style={styles.railOuter}>
                  {tabs.map((x) => (
                    <Chip key={x.id} selected={x.id === tab} onPress={() => setPicked(x.id)}>
                      {x.name}
                    </Chip>
                  ))}
                </ScrollView>
                <View style={{ gap: space['1'] }}>
                  {priceRows(data, packages, tab, consultation).map((r) => (
                    <Row key={'id' in r ? r.id : r.key} row={r} onOpen={tab === PACKAGES_TAB ? undefined : (id) => router.push({ pathname: '/treatments/[id]', params: { id } })} />
                  ))}
                </View>
              </View>
            );
          }}
        </ContentGate>
      </Screen>
    </>
  );
}

function Row({ row, onOpen }: { row: PriceRow; onOpen?: (id: string) => void }) {
  const { colors } = useTheme();
  if (row.kind === 'option')
    return (
      <Text variant="body" style={[styles.indent, styles.option]}>
        {row.label}
      </Text>
    );
  if (row.kind === 'sub')
    return (
      <Text variant="overline" tone="inkMuted" style={[styles.indent, styles.sub]}>
        {row.label}
      </Text>
    );
  const open = row.kind === 'service' && onOpen ? () => onOpen(row.id) : undefined;
  const head = (
    <View style={styles.head}>
      <Text variant="headline" style={styles.flex} tone={open ? 'primary' : undefined}>
        {row.name}
      </Text>
      <Text variant="body" strong style={styles.tabular}>
        {row.price}
      </Text>
      {open ? <Icon name="caret-right" size={16} tone="inkMuted" /> : null}
    </View>
  );
  // NF-19: the whole row is the 48 pt target, with a chevron as the cue.
  if (row.kind === 'service' && open)
    return (
      <FocusPressable accessibilityRole="link" accessibilityLabel={`${row.name}, ${row.price}`} onPress={open} style={[styles.service, styles.serviceLink, { borderTopColor: colors.line }]}>
        {head}
      </FocusPressable>
    );
  if (row.kind === 'service') return <View style={[styles.service, { borderTopColor: colors.line }]}>{head}</View>;
  return (
    <View style={[styles.pkg, { borderTopColor: colors.line }]} accessible accessibilityLabel={[row.name, row.price, row.sessions, row.save].filter(Boolean).join(', ')}>
      {head}
      <Text variant="caption" tone="inkMuted">
        {row.sessions}
      </Text>
      {row.save ? (
        <Text variant="caption" tone="success" style={styles.tabular}>
          {row.save}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  body: { gap: space['4'] },
  railOuter: { marginHorizontal: -space['5'] },
  rail: { gap: space['2'], paddingHorizontal: space['5'] },
  head: { flexDirection: 'row', alignItems: 'baseline', gap: space['3'] },
  tabular: { fontVariant: ['tabular-nums'] },
  service: { paddingTop: space['3'], paddingBottom: space['1'], borderTopWidth: 1 },
  serviceLink: { minHeight: 48, justifyContent: 'center' },
  pkg: { paddingVertical: space['3'], gap: space['0-5'], borderTopWidth: 1 },
  indent: { paddingLeft: space['4'] },
  option: { paddingVertical: space['1'], fontVariant: ['tabular-nums'] },
  sub: { paddingTop: space['2'] },
});
