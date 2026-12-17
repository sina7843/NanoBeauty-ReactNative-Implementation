import type { Visit, VisitsResponse } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { Stack, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppointmentPass, Banner, Button, ListGroup, ListRow, useToast } from '../../../components';
import { VisitGate } from '../../../booking/VisitGate';
import { addVisitToCalendar, careBeforeCount, isLate, lateBannerText, passStatus } from '../../../booking/visits';
import { useCatalog } from '../../../content/queries';
import { t } from '../../../i18n';
import { clinicDay, clinicTime, money } from '../../../i18n/format';
import { usePrepayStatus } from '../../../payments/prepay';
import { useSettings } from '../../../settings/useSettings';

/** `/visits/[id]` — VIS-02 (early, late, requested) and VIS-07 (completed, missed), hand-off mode (BOOK 18, 19). */
export default function VisitDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <>
      <Stack.Screen options={{ title: t('visit.title') }} />
      <VisitGate id={id} footer={(visit, data, offline) => <Actions visit={visit} data={data} offline={offline} />}>
        {(visit, data, offline) => <Detail visit={visit} data={data} offline={offline} />}
      </VisitGate>
    </>
  );
}

function useVisitState(visit: Visit, data: VisitsResponse) {
  const bootstrap = useSettings().data?.data;
  const settings = bootstrap?.settings;
  const [now] = useState(() => Date.now());
  const hours = settings?.freeChangeHours ?? 48;
  const upcoming = data.upcoming.some((v) => v.id === visit.id);
  const service = useCatalog().data?.data.services.find((s) => s.id === visit.serviceId);
  return { bootstrap, settings, hours, upcoming, late: upcoming && isLate(visit, hours, now), service };
}

/** Fixed footer (VIS-02 / VIS-07). Changes go through the hand-off screens so each one is recorded (BV-5). */
function Actions({ visit, data, offline }: { visit: Visit; data: VisitsResponse; offline: boolean }) {
  const router = useRouter();
  const { hours, upcoming, late, service } = useVisitState(visit, data);
  const lateChange = `/visits/${visit.id}/late-change` as Href;
  if (!upcoming) {
    return service?.status === 'live' ? (
      <Button size="lg" fullWidth icon="calendar-plus" onPress={() => router.push({ pathname: '/book/service', params: { service: service.id } })}>
        {t('visit.bookAgain')}
      </Button>
    ) : null;
  }
  if (visit.openRequest) return null;
  if (late) {
    return (
      <Button size="lg" fullWidth icon="phone" disabled={offline} onPress={() => router.push(lateChange)}>
        {t('visit.contactClinic')}
      </Button>
    );
  }
  return (
    <View style={styles.actions}>
      <Button
        variant="secondary"
        fullWidth
        iconAfter="arrow-square-out"
        disabled={offline}
        // R5-VIS-1 (VIS-02 board): straight to BKG-08; a change is not a new booking, so no BKG-12 and nothing is added
        // to the basket. BKG-08 still applies the prepay gate and records the hand-off.
        onPress={() => router.push('/book/fresha')}
      >
        {t('visit.changeFresha')}
      </Button>
      <Button variant="tertiary" fullWidth disabled={offline} onPress={() => router.push(lateChange)}>
        {t('visit.askClinic', { hours })}
      </Button>
    </View>
  );
}

function Detail({ visit, data, offline }: { visit: Visit; data: VisitsResponse; offline: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const { bootstrap, settings, hours, upcoming, late, service } = useVisitState(visit, data);
  const zone = bootstrap?.clinic.timezone ?? 'America/Vancouver';
  const careBefore = service ? careBeforeCount(service.care) : 0;
  const request = visit.openRequest;
  // PAYMENT-RULES §5: an unused full or financed prepayment becomes clinic credit ("Your {amount} payment…").
  const prepaid = usePrepayStatus().data?.deposit;
  const paidAhead = !!prepaid && prepaid.status === 'unused' && (prepaid.plan === 'full' || prepaid.plan === 'financed');

  const calendar = async () => {
    const result = await addVisitToCalendar(visit, bootstrap?.clinic.address ?? t('pass.location'));
    if (result !== 'opened') toast({ tone: 'warning', message: t(result === 'denied' ? 'cal.denied' : 'cal.unavailable') });
  };

  return (
    <>
      {offline ? (
        <Banner tone="offline" title={t('offline.title')}>
          {t('offline.banner')}
        </Banner>
      ) : null}
      <AppointmentPass
        // VIS-02 / VIS-07: the pass title is the treatment only (NG-BV-other e).
        service={visit.serviceName}
        date={clinicDay(visit.startsAt, zone)}
        time={clinicTime(visit.startsAt, zone)}
        provider={visit.professional}
        // NF-48: the clinic's address, as on Home (not the built-in fallback).
        location={bootstrap?.clinic.address}
        status={passStatus(visit)}
        eyebrow={upcoming ? t('pass.yourVisit') : t('pass.past')}
        onAddToCalendar={upcoming ? calendar : undefined}
      />

      {/* Banners sit below the pass (VIS-02, VIS-07). */}
      {upcoming && request ? (
        <Banner tone="info" title={t('visit.requested.title')}>
          {t(request.type === 'cancel' ? 'visit.requested.cancel' : 'visit.requested.change')}
        </Banner>
      ) : late && settings ? (
        <Banner tone="warning" title={t('visit.late.title', { hours })}>
          {lateBannerText(settings, paidAhead ? prepaid!.amountCAD : visit.depositCAD, paidAhead)}
        </Banner>
      ) : upcoming && visit.source === 'fresha_sync' ? (
        <Banner tone="info" title={t('visit.handoff.title')}>
          {t('visit.handoff.body')}
        </Banner>
      ) : null}
      {visit.status === 'noshow' ? (
        <Banner tone="warning" title={t('visit.missed.title')}>
          {visit.depositCAD ? t('visit.missed.body', { deposit: money(visit.depositCAD) }) : t('visit.missed.bodyNoAmount')}
        </Banner>
      ) : null}

      <ListGroup>
        {/* NG-BV-other c: "1 step" / "{n} steps"; no row when nothing is due before the visit. */}
        {upcoming && service && careBefore > 0 ? (
          <ListRow
            icon="calendar-check"
            title={t('visit.care')}
            subtitle={careBefore === 1 ? t('visit.careSubOne') : t('visit.careSub', { count: careBefore })}
            onPress={() => router.push({ pathname: '/care/[visitId]', params: { visitId: visit.id, back: t('visit.title') } })}
          />
        ) : null}
        {visit.status === 'completed' && service?.care.length ? (
          <ListRow icon="first-aid-kit" title={t('visit.aftercare')} subtitle={t('visit.aftercareSub')} onPress={() => router.push({ pathname: '/care/[visitId]', params: { visitId: visit.id, back: t('visit.title') } })} />
        ) : null}
        <ListRow
          icon="question"
          title={t('visit.help')}
          subtitle={t('visit.helpSub', { ref: visit.ref })}
          onPress={() => router.push({ pathname: '/support/contact', params: { reference: visit.ref, topic: t('visit.topic'), back: t('visit.title') } })}
        />
      </ListGroup>
    </>
  );
}

const styles = StyleSheet.create({
  actions: { gap: space['1'] },
});
