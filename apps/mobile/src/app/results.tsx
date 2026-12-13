import type { Result } from '@nano/contracts';
import { radius, space } from '@nano/design-tokens';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, Chip, EmptyState, PhotoFrame, Screen, Skeleton, Text } from '../components';
import { ContentGate } from '../content/ContentGate';
import { imageFor } from '../content/images';
import { useCatalog, useResults } from '../content/queries';
import { t } from '../i18n';
import { useTheme } from '../theme/ThemeProvider';

/**
 * `/results` — RES-01 Before and after (design v1.4, D-QA-64): the pairs that are on in STF-48, with captions, filter
 * chips per treatment (`?service=` from TRT-05 preselects one) and the empty state when the Owner turns them all off.
 */
export default function Results() {
  const { service } = useLocalSearchParams<{ service?: string }>();
  const results = useResults();
  const catalog = useCatalog();
  const [picked, setPicked] = useState<string | null>(service ?? null);
  const names = new Map((catalog.data?.data.services ?? []).map((s) => [s.id, s.name]));
  return (
    <>
      <Stack.Screen options={{ title: t('res.title') }} />
      <Screen topInset={false}>
        <Text variant="caption" tone="inkMuted">
          {t('res.intro')}
        </Text>
        <ContentGate query={results} skeleton={<Skeleton lines={4} />}>
          {(data) => {
            const all = data.results;
            if (!all.length)
              return (
                <EmptyState icon="eye" title={t('res.empty.title')}>
                  {t('res.empty.body')}
                </EmptyState>
              );
            const filters = [...new Set(all.map((r) => r.serviceId))];
            const current = picked && filters.includes(picked) ? picked : null;
            const shown = current ? all.filter((r) => r.serviceId === current) : all;
            return (
              <View style={styles.body}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail} style={styles.railOuter}>
                  <Chip selected={current === null} onPress={() => setPicked(null)}>
                    {t('res.all')}
                  </Chip>
                  {filters.map((id) => (
                    <Chip key={id} selected={current === id} onPress={() => setPicked(id)}>
                      {names.get(id) ?? id}
                    </Chip>
                  ))}
                </ScrollView>
                {shown.map((r) => (
                  <Pair key={r.id} result={r} name={names.get(r.serviceId) ?? ''} />
                ))}
              </View>
            );
          }}
        </ContentGate>
      </Screen>
    </>
  );
}

function Pair({ result, name }: { result: Result; name: string }) {
  const router = useRouter();
  const { colors } = useTheme();
  return (
    <View style={[styles.pair, { borderTopColor: colors.line }]}>
      <View style={styles.title}>
        {name ? (
          <Text variant="headline" accessibilityRole="header">
            {name}
          </Text>
        ) : null}
        <Text variant="caption" tone="inkMuted">
          {result.caption}
        </Text>
      </View>
      <View style={styles.photos}>
        {(['before', 'after'] as const).map((side) => (
          <View key={side} style={styles.photo}>
            <View style={styles.rounded}>
              <PhotoFrame source={imageFor(result[side].photo)} alt={result[side].alt} ratio="4 / 5" rounded={false} />
            </View>
            <Text variant="caption" tone="inkMuted">
              {t(side === 'before' ? 'res.before' : 'res.after')}
            </Text>
          </View>
        ))}
      </View>
      {name ? (
        <Button variant="tertiary" iconAfter="caret-right" onPress={() => router.push({ pathname: '/treatments/[id]', params: { id: result.serviceId } })}>
          {t('res.about')}
        </Button>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { gap: space['6'] },
  railOuter: { marginHorizontal: -space['5'] },
  rail: { gap: space['2'], paddingHorizontal: space['5'] },
  pair: { gap: space['3'], paddingTop: space['6'], borderTopWidth: StyleSheet.hairlineWidth, alignItems: 'flex-start' },
  title: { gap: 2 },
  photos: { flexDirection: 'row', gap: space['3'], alignSelf: 'stretch' },
  photo: { flex: 1, gap: 6 },
  rounded: { borderRadius: radius.md, overflow: 'hidden' },
});
