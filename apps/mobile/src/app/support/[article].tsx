import { space } from '@nano/design-tokens';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Badge, Chip, Screen, Skeleton, Text } from '../../components';
import { ContentGate } from '../../content/ContentGate';
import { useArticle } from '../../content/queries';
import { t } from '../../i18n';
import { useTheme } from '../../theme/ThemeProvider';

/** `/support/[article]` — SUP-02 help article, from published content (cached for offline reading). */
export default function SupportArticle() {
  const router = useRouter();
  const { article } = useLocalSearchParams<{ article: string }>();
  const query = useArticle(article);
  const [helped, setHelped] = useState(false);
  const { colors } = useTheme();
  return (
    <>
      <Stack.Screen options={{ title: '', headerBackTitle: t('back.help') }} />
      <Screen topInset={false}>
        <ContentGate query={query} skeleton={<Skeleton lines={4} media={false} />}>
          {(a) => (
            <>
              <Text variant="titleLg" accessibilityRole="header">
                {a.title}
              </Text>
              {a.sample ? <Badge tone="sample">{t('sup.sampleAnswer')}</Badge> : null}
              {a.body.map((p) => (
                <Text key={p} variant="bodyLg">
                  {p}
                </Text>
              ))}
              {/* SUP-02: 1 px top rule, 8 px padding, "Did this help?" body 600 (N-TRT-6). */}
              <View testID="article-helped" style={[styles.helped, { borderTopColor: colors.line }]}>
                <Text variant="body" strong>
                  {t('sup.helped')}
                </Text>
                <View style={styles.chips}>
                  <Chip selected={helped} onPress={() => setHelped(true)}>
                    {t('sup.yes')}
                  </Chip>
                  <Chip onPress={() => router.push({ pathname: '/support/contact', params: { topic: a.title, back: t('back.help') } })}>{t('sup.no')}</Chip>
                </View>
              </View>
            </>
          )}
        </ContentGate>
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  helped: { gap: space['2'], paddingTop: space['2'], borderTopWidth: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space['2'] },
});
