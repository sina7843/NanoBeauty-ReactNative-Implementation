import { radius, space } from '@nano/design-tokens';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Redirect, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Badge, Button, ConsentRow, Icon, Screen, Text, type IconName } from '../../components';
import { basket, useBasket } from '../../booking/basket';
import { bookableService, summarize } from '../../booking/summary';
import { useCatalog } from '../../content/queries';
import { t } from '../../i18n';
import { useModalClose } from '../../navigation/modalClose';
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

  if (dismissed === null || catalogQuery.isPending || adding) return null;
  // Without a catalogue (offline, no saved copy) the hand-off screen still guards the post.
  const summary = catalog ? summarize(items, catalog, null) : null;
  // A treatment was asked for but nothing bookable is left: the picker (BKG-01), never a hand-off that can only fail.
  // (Open Fresha and a professional's page come here with an empty basket on purpose.)
  if (summary && (service || items.length) && !summary.lines.length) return <Redirect href="/book/service" />;
  // A per-area (laser) treatment always goes through BKG-10 first.
  if (summary?.needsAreas) return <Redirect href={{ pathname: '/book/areas', params: { service: summary.needsAreas.id } }} />;
  if (dismissed) return <Redirect href="/book/fresha" />;

  const next = async () => {
    if (dontShow) await AsyncStorage.setItem(DISMISSED_KEY, '1').catch(() => undefined);
    router.push('/book/fresha');
  };

  const steps: readonly (readonly ['how.step1.title' | 'how.step2.title' | 'how.step3.title', 'how.step1.body' | 'how.step2.body' | 'how.step3.body', IconName])[] = [
    ['how.step1.title', 'how.step1.body', 'compass'],
    ['how.step2.title', 'how.step2.body', 'arrow-square-out'],
    ['how.step3.title', 'how.step3.body', 'calendar-check'],
  ];

  return (
    <>
      {/* R4-BKG-4: pushed inside the booking modal the back reads "Back". */}
      <Stack.Screen options={{ title: t('bkg.title'), headerBackTitle: t('common.back'), ...close }} />
      <Screen
        topInset={false}
        footer={
          <Button size="lg" fullWidth onPress={next}>
            {t('bkg.continue')}
          </Button>
        }
      >
        <Text variant="titleLg" accessibilityRole="header">
          {t('how.title')}
        </Text>
        <Text variant="body" tone="inkMuted">
          {t('how.body')}
        </Text>
        <View style={styles.steps}>
          {steps.map(([title, body, icon]) => (
            <View key={title} style={styles.step} accessible>
              <View style={[styles.stepIcon, { backgroundColor: colors.surfaceTint }]}>
                <Icon name={icon} size={20} tone="onTint" />
              </View>
              <View style={styles.stepText}>
                <Text variant="headline">{t(title)}</Text>
                <Text variant="body" tone="inkMuted">
                  {t(body)}
                </Text>
              </View>
            </View>
          ))}
        </View>
        <Badge tone="sample">
          {t('how.assumption')}
        </Badge>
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
