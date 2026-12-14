import type { Visit, VisitsResponse } from '@nano/contracts';
import { useRouter, type Href } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { setReturnTo } from '../../auth/flow';
import { AppointmentPass, Banner, Button, EmptyState, IconButton, ListGroup, ListRow, Screen, SegmentedControl, Skeleton, Text, useToast } from '../../components';
import { NotSynced } from '../../booking/NotSynced';
import { addVisitToCalendar, byClock, passStatus, pastRowState, syncNote, useVisits } from '../../booking/visits';
import { t } from '../../i18n';
import { clinicDate, clinicDateLong, clinicDay, clinicTime } from '../../i18n/format';

import { useSettings } from '../../settings/useSettings';
import { FocusPressable } from '../../components/press';
import { useNow } from '../../lib/useNow';

type Tab = 'upcoming' | 'past';

/** VIS-01 (upcoming, past, empty, guest, offline; synced / not synced). Every Home, Treatments and Visits screen carries one Book button (D28). */
export default function Visits() {
  const router = useRouter();
  const { status } = useAuth();
  return (
    <Screen
      tabbed
      title={t('tab.visits')}
      trailing={<IconButton icon="user-circle" label={t('nav.account')} variant="tonal" onPress={() => router.push('/account')} />}
      // Book only once signed in (VIS-01 guest has none); the label is the short "Book" (HOM-02, TRT-01).
      fab={
        status === 'signedIn' ? (
          <Button icon="calendar-plus" onPress={() => router.push('/book/service')}>
            {t('home.bookShort')}
          </Button>
        ) : undefined
      }
    >
      {status === 'guest' ? (
        <EmptyState
          icon="calendar-blank"
          title={t('vis.guest.title')}
          actions={
            <Button
              fullWidth
              onPress={() => {
                setReturnTo('/visits');
                router.push('/auth/phone');
              }}
            >
              {t('home.signIn')}
            </Button>
          }
        >
          {t('vis.guest.body')}
        </EmptyState>
      ) : status === 'signedIn' ? (
        <SignedIn />
      ) : null}
    </Screen>
  );
}

function SignedIn() {
  const visits = useVisits();
  const zone = useSettings().data?.data.clinic.timezone ?? 'America/Vancouver';
  // NG-BV-7: the Upcoming/Past control stays at the top in every signed-in state, synced or not.
  const [tab, setTab] = useState<Tab>('upcoming');
  const now = useNow();
  if (visits.data) {
    const { data, source, savedAt } = visits.data;
    // NG-BV-8: a copy from another day names the day ("saved Tue 14 Oct, 9:41 am").
    const sameDay = clinicDay(savedAt, zone, now) === clinicDay(new Date(now).toISOString(), zone, now);
    // VIS-01 order (R4-BKG-1): Upcoming/Past, the sync note, the offline banner, then the pass and lists.
    const banner =
      source === 'cache' ? (
        <Banner tone="offline" title={t('offline.title')}>
          {sameDay ? t('vis.offline', { time: clinicTime(savedAt, zone) }) : t('vis.offlineDay', { day: clinicDay(savedAt, zone, now), time: clinicTime(savedAt, zone) })}
        </Banner>
      ) : null;
    return (
      <>
        <SegmentedControl
          label={t('tab.visits')}
          options={[t('vis.upcoming'), t('vis.past')]}
          value={tab === 'upcoming' ? t('vis.upcoming') : t('vis.past')}
          onChange={(v) => setTab(v === t('vis.past') ? 'past' : 'upcoming')}
        />
        {data.sync === 'not_connected' ? (
          <>
            {banner}
            <NotSynced />
          </>
        ) : (
          <Lists data={data} zone={zone} tab={tab} now={now} note={syncNote(data, source === 'cache', zone)} banner={banner} />
        )}
      </>
    );
  }
  if (visits.isError) {
    return (
      <Banner
        tone="danger"
        title={t('error.title')}
        action={
          <Button variant="secondary" size="sm" onPress={() => visits.refetch()}>
            {t('error.retry')}
          </Button>
        }
      >
        {t('error.body')}
      </Banner>
    );
  }
  return <Skeleton lines={3} />;
}

function Lists({ data: raw, zone, note, tab, now, banner }: { data: VisitsResponse; zone: string; note: string | null; tab: Tab; now: number; banner: ReactNode }) {
  const router = useRouter();
  const toast = useToast();
  const address = useSettings().data?.data.clinic.address ?? t('pass.location');
  const clocked = byClock(raw, now);
  // VIS-01 (Group B, D-QA-40): a cancelled visit that hasn't happened yet stays under Upcoming as a compact pass with
  // the pass's own "Cancelled" status (never the next appointment) and opens VIS-05.
  const cancelledAhead = (v: Visit) => v.status === 'cancelled' && Date.parse(v.startsAt) > now;
  const cancelled = [...clocked.upcoming, ...clocked.past].filter(cancelledAhead);
  const data = { upcoming: clocked.upcoming.filter((v) => v.status !== 'cancelled'), past: clocked.past.filter((v) => !cancelledAhead(v)) };
  const open = (v: Visit) => router.push((cancelledAhead(v) ? `/visits/${v.id}/cancelled` : `/visits/${v.id}`) as Href);
  // Past list (VIS-01): grouped under a year header, so the date drops the year; "Done" / "Missed" / "Cancelled".
  const pastRow = (v: Visit) => {
    const date = clinicDate(v.startsAt, zone, Date.parse(v.startsAt));
    const when = v.professional ? t('vis.withPro', { date, pro: v.professional }) : date;
    const row = pastRowState(v.status);
    return (
      <ListRow
        key={v.id}
        icon={row.icon}
        title={v.serviceName}
        subtitle={v.detail ? `${v.detail} · ${when}` : when}
        value={t(row.label)}
        onPress={() => open(v)}
      />
    );
  };
  const years = [...new Set(data.past.map((v) => clinicDateLong(v.startsAt, zone).slice(-4)))];
  const [next, ...rest] = data.upcoming;
  const later = [...rest, ...cancelled].sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  // Later visits: compact passes, eyebrow "Upcoming" (VIS-01).
  const compact = (v: Visit) => (
    <FocusPressable key={v.id} accessibilityRole="button" accessibilityLabel={`${v.serviceName}, ${clinicDay(v.startsAt, zone)} ${clinicTime(v.startsAt, zone)}`} onPress={() => open(v)}>
      <AppointmentPass
        compact
        service={v.serviceName}
        date={clinicDay(v.startsAt, zone)}
        time={clinicTime(v.startsAt, zone)}
        provider={v.professional}
        status={passStatus(v)}
        eyebrow={t('pass.upcoming')}
      />
    </FocusPressable>
  );
  const calendar = async (v: Visit) => {
    const result = await addVisitToCalendar(v, address);
    if (result !== 'opened') toast({ tone: 'warning', message: t(result === 'denied' ? 'cal.denied' : 'cal.unavailable') });
  };

  return (
    <>
      {tab === 'upcoming' && next && note ? (
        <Text variant="caption" tone="inkMuted">
          {note}
        </Text>
      ) : null}
      {banner}
      {tab === 'upcoming' ? (
        next ? (
          <>
            <AppointmentPass
              service={next.serviceName}
              date={clinicDay(next.startsAt, zone)}
              time={clinicTime(next.startsAt, zone)}
              provider={next.professional}
              status={passStatus(next)}
              eyebrow={t('pass.next')}
              onAddToCalendar={() => calendar(next)}
              onManage={() => open(next)}
            />
            {later.map(compact)}
          </>
        ) : (
          <>
            <EmptyState
              icon="calendar-blank"
              title={t('vis.empty.title')}
              actions={
                <Button fullWidth onPress={() => router.push('/book/service')}>
                  {t('vis.bookTreatment')}
                </Button>
              }
            >
              {t('vis.empty.body')}
            </EmptyState>
            {cancelled.map(compact)}
          </>
        )
      ) : data.past.length ? (
        years.map((year) => (
          <ListGroup key={year} header={year}>
            {data.past.filter((v) => clinicDateLong(v.startsAt, zone).endsWith(year)).map(pastRow)}
          </ListGroup>
        ))
      ) : (
        <EmptyState icon="clock-counter-clockwise" title={t('vis.pastEmpty.title')}>
          {t('vis.pastEmpty.body')}
        </EmptyState>
      )}
    </>
  );
}
