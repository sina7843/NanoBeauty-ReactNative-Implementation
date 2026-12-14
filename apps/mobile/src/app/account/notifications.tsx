import { preferencesSchema, type Preferences } from '@nano/contracts';
import { radius, space } from '@nano/design-tokens';
import { useQueryClient } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { usePreferences } from '../../account/queries';
import { useAuth } from '../../auth/AuthProvider';
import { SignInGate } from '../../auth/SignInGate';
import { Banner, Button, Screen, Skeleton, Switch, Text } from '../../components';
import { quietHoursLabel } from '../../content/clinic';
import { t } from '../../i18n';
import { reminderTimingLabel } from '../../i18n/format';
import { useSettings } from '../../settings/useSettings';
import { useTheme } from '../../theme/ThemeProvider';
import { getNotificationPermission, type PermissionState } from '../../platform/notifications';

/**
 * `/account/notifications` — ACC-03 (NOTIF 04). Booking messages are transactional and locked on; offers are the
 * separate marketing consent. The OS permission is only explained here (PRIV 06).
 */
export default function Notifications() {
  return (
    <>
      <Stack.Screen options={{ title: t('ntf.title') }} />
      <Screen topInset={false}>
        <SignInGate>
          <Settings />
        </SignInGate>
      </Screen>
    </>
  );
}

function Settings() {
  const { session } = useAuth();
  const queryClient = useQueryClient();
  const prefs = usePreferences();
  const { colors } = useTheme();
  const bootstrap = useSettings().data?.data;
  const [os, setOs] = useState<PermissionState | null>(null);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);

  const checkOs = useCallback(() => {
    getNotificationPermission().then(setOs);
  }, []);
  useEffect(() => {
    checkOs();
    // Coming back from Settings re-reads the permission.
    const sub = AppState.addEventListener('change', (s) => s === 'active' && checkOs());
    return () => sub.remove();
  }, [checkOs]);

  async function change(patch: Partial<Preferences>) {
    const current = prefs.data!;
    const next = { reminders: current.reminders, aftercare: current.aftercare, marketing: current.marketing, ...patch };
    setSaving(true);
    setFailed(false);
    try {
      // The switch shows the saved value only once the server has it.
      const res = await session.authed('/v1/me/preferences', { method: 'PUT', body: next });
      queryClient.setQueryData(['preferences'], preferencesSchema.parse(res.body));
      queryClient.invalidateQueries({ queryKey: ['me'] });
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  if (!prefs.data) {
    return prefs.isError ? (
      <Banner tone="danger" title={t('error.title')} action={<Button variant="secondary" size="sm" onPress={() => prefs.refetch()}>{t('error.retry')}</Button>}>
        {t('error.body')}
      </Banner>
    ) : (
      <Skeleton lines={4} media={false} />
    );
  }
  const p = prefs.data;
  // R5-ACC-3: when the app sends reminders, the timing is the clinic's setting. Fresha's own timing is unknown
  // (who sends reminders is an open clinic question), so that case keeps today's detail.
  const reminderDetail = bootstrap?.settings.reminderSender === 'app' ? reminderTimingLabel(bootstrap.settings.reminderHours) : t('ntf.remindersSub');
  return (
    <>
      {os === 'denied' ? (
        // ACC-03: the warning has no action (board `action` none); the body says where to turn them on.
        <Banner tone="warning" title={t('ntf.offTitle')}>
          {t('ntf.offBody')}
        </Banner>
      ) : null}
      {failed ? (
        <Banner tone="danger" title={t('error.title')}>
          {t('ntf.saveError')}
        </Banner>
      ) : null}
      {/* ACC-03: the four switches share one surface card (radius 14, line border, 16 pt sides), divided like a ListGroup. */}
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
        {[
          <Switch key="booking" label={t('ntf.booking')} detail={t('ntf.bookingSub')} value locked />,
          <Switch key="reminders" label={t('ntf.reminders')} detail={reminderDetail} value={p.reminders} disabled={saving} onValueChange={(v) => change({ reminders: v })} />,
          <Switch key="aftercare" label={t('ntf.aftercare')} detail={t('ntf.aftercareSub')} value={p.aftercare} disabled={saving} onValueChange={(v) => change({ aftercare: v })} />,
          <Switch key="offers" label={t('ntf.offers')} detail={t('ntf.offersSub')} value={p.marketing} disabled={saving} onValueChange={(v) => change({ marketing: v })} />,
        ].map((row, i) => (
          <View key={i} style={i > 0 ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line } : undefined}>
            {row}
          </View>
        ))}
      </View>
      {/* Quiet hours are the clinic's setting (DECISIONS 2026-10-07), not a fixed sentence. */}
      <Text variant="caption" tone="inkMuted">
        {bootstrap?.settings.quietHours ? quietHoursLabel(bootstrap.settings.quietHours, bootstrap.clinic.timezone) : t('ntf.quiet')}
      </Text>
    </>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.md, borderWidth: 1, paddingHorizontal: space['4'] },
});
