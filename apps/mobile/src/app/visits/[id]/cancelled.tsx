import type { Visit } from '@nano/contracts';
import { Redirect, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { AsyncStatus, Button } from '../../../components';
import { VisitGate } from '../../../booking/VisitGate';
import { t } from '../../../i18n';
import { clinicDay } from '../../../i18n/format';
import { useSettings } from '../../../settings/useSettings';
import { space } from '@nano/design-tokens';
import { StyleSheet, View } from 'react-native';

/**
 * `/visits/[id]/cancelled` — VIS-05 (opened from NTF-04). Shown only for a visit the booking source reports as
 * cancelled (truth first); any other visit goes to its detail screen.
 */
export default function VisitCancelled() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <>
      {/* VIS-05 is a full-screen status for the cancelled result only: no top bar, buttons on the page (NG-BV-9, R4-BKG-2/5). */}
      <VisitGate id={id} headerless={(v) => v.status === 'cancelled'} footerVariant="plain" footer={(visit) => (visit.status === 'cancelled' ? <Actions visit={visit} /> : undefined)}>
        {(visit) => <Cancelled visit={visit} />}
      </VisitGate>
    </>
  );
}

function Actions({ visit }: { visit: Visit }) {
  const router = useRouter();
  return (
    <View style={styles.actions}>
      <Button size="lg" fullWidth onPress={() => router.push(visit.serviceId ? { pathname: '/book/service', params: { service: visit.serviceId } } : '/book/service')}>
        {t('cancelled.again')}
      </Button>
      <Button fullWidth variant="tertiary" onPress={() => router.replace('/visits')}>
        {t('cancelled.back')}
      </Button>
    </View>
  );
}

function Cancelled({ visit }: { visit: Visit }) {
  const zone = useSettings().data?.data.clinic.timezone ?? 'America/Vancouver';
  if (visit.status !== 'cancelled') return <Redirect href={`/visits/${visit.id}` as Href} />;
  // VIS-05: AsyncStatus success with the reference; "Book another time" / "Back to visits" sit in the footer.
  // Content `padding: 72px 20px 16px; gap: 24px` (R5-DS-8).
  return (
    <View style={styles.result}>
      <AsyncStatus state="success" title={t('cancelled.title')} reference={visit.ref}>
        {t('cancelled.body', { service: visit.serviceName, date: clinicDay(visit.startsAt, zone) })}
      </AsyncStatus>
    </View>
  );
}

const styles = StyleSheet.create({ actions: { gap: space['1'] }, result: { paddingTop: 72, gap: space['6'] } });
