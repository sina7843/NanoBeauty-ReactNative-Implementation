import { size, space } from '@nano/design-tokens';
import * as Application from 'expo-application';
import { useEffect, useState, type ReactNode } from 'react';
import { BackHandler, Linking, Platform, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, EmptyState, SupportContext, Text } from '../components';
import { directionsUrl, hoursLabel } from '../content/clinic';
import { t } from '../i18n';
import { clinicHour, timeZoneLabel } from '../i18n/format';
import { useSettings } from '../settings/useSettings';
import { useTheme } from '../theme/ThemeProvider';

// ENT-02 / ENT-03 blocking screens. Rendered by the root layout in place of the whole navigator, so deep
// links, notification opens and warm resumes can't bypass them.

/** Store/dialer/maps links can fail (no handler); never surface an unhandled rejection. */
const openSafely = (url: string) => {
  Linking.openURL(url).catch(() => undefined);
};

/** ENT-02/03/04 body: held to the centred `contentMax` column on tablets (as `Screen`); scrolls at large text sizes. */
export function EntryLayout({ children, align = 'center' }: { children: ReactNode; align?: 'center' | 'end' }) {
  const { colors } = useTheme();
  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: colors.bg }]}>
      <ScrollView contentContainerStyle={[styles.body, align === 'end' ? styles.end : styles.center]}>{children}</ScrollView>
    </SafeAreaView>
  );
}

/**
 * "Call the clinic" on ENT-02/03 opens the SUP-03 content inside the gate: the navigator isn't mounted, so
 * `/support/contact` can't be pushed. Back (the button or Android back) returns to the gate.
 */
function useContactView() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setOpen(false);
      return true;
    });
    return () => sub.remove();
  }, [open]);
  return { open, show: () => setOpen(true), close: () => setOpen(false) };
}

function GateContact({ onBack }: { onBack: () => void }) {
  const data = useSettings().data?.data;
  const clinic = data?.clinic;
  const phone = clinic?.phone ?? null;
  const reply = clinic?.supportReplyTime;
  return (
    <EntryLayout>
      <SupportContext
        topic={t('support.generalTopic')}
        hours={hoursLabel(data?.settings.clinicHours ?? null) ?? t('sup.hoursPending')}
        response={reply ? t('sup.replies', { time: reply }) : undefined}
        phone={phone}
        textLine={clinic?.textLine ?? null}
        // No `onAsk`: the question form needs the navigator and a session; neither exists in the gate.
        sample={!!data?.settings.sample}
      />
      {/* Without a phone the card has no action: the clinic's address and Directions are the way to reach it. */}
      {!phone && clinic ? (
        <>
          <Text variant="body">{clinic.address}</Text>
          <Button variant="secondary" icon="map-trifold" fullWidth onPress={() => openSafely(directionsUrl(clinic))}>
            {t('sup.directions')}
          </Button>
        </>
      ) : null}
      <Button variant="tertiary" fullWidth onPress={onBack}>
        {t('common.back')}
      </Button>
    </EntryLayout>
  );
}

/** ENT-02 */
export function UpdateRequired() {
  const store = useSettings().data?.data.app.storeUrl;
  const contact = useContactView();
  const url =
    Platform.OS === 'ios'
      ? (store?.ios ?? null)
      : (store?.android ?? (Application.applicationId ? `https://play.google.com/store/apps/details?id=${Application.applicationId}` : null));
  if (contact.open) return <GateContact onBack={contact.close} />;
  return (
    <EntryLayout>
      <EmptyState icon="arrow-clockwise" title={t('ent.update.title')}>
        {t('ent.update.body')}
      </EmptyState>
      <Button size="lg" fullWidth disabled={!url} onPress={() => url && openSafely(url)}>
        {t('ent.update.action')}
      </Button>
      {/* Button README: a disabled button says why, nearby. */}
      {!url ? (
        <Text variant="caption" tone="inkMuted" style={styles.caption}>
          {t('ent.update.noStore')}
        </Text>
      ) : null}
      <Button variant="tertiary" icon="phone" fullWidth onPress={contact.show}>
        {t('ent.callClinic')}
      </Button>
    </EntryLayout>
  );
}

/** ENT-03 — the end time is the server's maintenance window in clinic-local time. */
export function Maintenance() {
  const data = useSettings().data?.data;
  const contact = useContactView();
  const until = data?.app.maintenance?.until;
  const zone = data?.clinic.timezone ?? 'America/Vancouver';
  if (contact.open) return <GateContact onBack={contact.close} />;
  return (
    <EntryLayout>
      <EmptyState icon="hourglass-medium" title={t('ent.maintenance.title')}>
        {until ? t('ent.maintenance.body', { time: clinicHour(until, zone), zone: timeZoneLabel(zone) }) : undefined}
      </EmptyState>
      <Button variant="secondary" icon="phone" fullWidth onPress={contact.show}>
        {t('ent.callClinic')}
      </Button>
    </EntryLayout>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  body: { flexGrow: 1, width: '100%', maxWidth: size.contentMax, alignSelf: 'center', gap: space['2'], paddingHorizontal: space['5'] },
  center: { justifyContent: 'center' },
  end: { justifyContent: 'flex-end', paddingBottom: space['12'] },
  caption: { textAlign: 'center' },
});
