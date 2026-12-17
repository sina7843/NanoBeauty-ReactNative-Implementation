import { space } from '@nano/design-tokens';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Linking, StyleSheet, View } from 'react-native';
import { Badge, Banner, Button, RichText, Screen, Skeleton, Text } from '../../components';
import { ContentGate } from '../../content/ContentGate';
import { usePolicy } from '../../content/queries';
import { useSettings } from '../../settings/useSettings';
import { t } from '../../i18n';
import { calendarDate } from '../../i18n/format';

/** `/legal/[doc]` — ACC-11 versioned policy (online / saved copy offline). Old versions stay on the server. */
export default function LegalDoc() {
  const { doc } = useLocalSearchParams<{ doc: string }>();
  const query = usePolicy(doc);
  const title = query.data?.data.title ?? '';
  const digits = useSettings().data?.data.clinic.phone?.replace(/[^\d+]/g, '');
  return (
    <>
      {/* R4-ACC-4: ACC-11 back label "Back". */}
      <Stack.Screen options={{ title, headerBackTitle: t('common.back') }} />
      {/* ACC-11 (v1.4): blocks 20 apart; each section's heading and text 6 apart (R5-DS-7). */}
      <Screen
        topInset={false}
        gap={space['5']}
        // NF-05: the booking policy ends with "Call or text the clinic"; terms and privacy have no footer.
        footer={
          doc === 'booking' && digits ? (
            <Button variant="secondary" icon="phone" fullWidth onPress={() => Linking.openURL(`tel:${digits}`)}>
              {t('pay.callClinic')}
            </Button>
          ) : undefined
        }
      >
        <ContentGate query={query} skeleton={<Skeleton lines={5} media={false} />} offlineBanner={false}>
          {(p) => (
            <>
              <View style={styles.meta}>
                <Text variant="caption" tone="inkMuted">
                  {t('legal.version', { version: p.version, date: calendarDate(p.updatedOn) })}
                </Text>
                {p.sample ? <Badge tone="sample">{t('legal.sample')}</Badge> : null}
              </View>
              {query.data?.source === 'cache' ? (
                <Banner tone="offline" title={t('legal.saved.title')}>
                  {t('legal.saved.body', { version: p.version })}
                </Banner>
              ) : null}
              {p.sections.map((s, i) => (
                <View key={i} style={styles.section}>
                  {s.heading ? (
                    // ACC-11 (v1.4): section headings are headline, the text is body.
                    <Text variant="headline" accessibilityRole="header">
                      {s.heading}
                    </Text>
                  ) : null}
                  <RichText variant="body">{s.body}</RichText>
                </View>
              ))}
            </>
          )}
        </ContentGate>
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  // Version caption and Sample badge spread apart (ACC-11).
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space['2'], flexWrap: 'wrap' },
  section: { gap: 6 },
});
