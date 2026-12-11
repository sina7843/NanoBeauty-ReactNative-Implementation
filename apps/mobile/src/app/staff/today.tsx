import { todaySchema } from '@nano/contracts';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { Banner, Button, EmptyState, ListGroup, ListRow, QueueItem, Skeleton, Text, type QueueStatus } from '../../components';
import { t, type StringKey } from '../../i18n';
import { clinicDate, clinicDay, clinicTime, sinceLabel } from '../../i18n/format';
import { useSettings } from '../../settings/useSettings';
import { useStaffQuery } from '../../staff/api';
import { StaffScreen } from '../../staff/StaffScreen';

const VISIT_STATUS: Record<string, StringKey | null> = { confirmed: null, pending: 'today.visitStatus.pending', changed: 'today.visitStatus.changed', completed: 'today.visitStatus.completed' };
const visitStatus = (s: string) => {
  const key = VISIT_STATUS[s];
  return key ? t(key) : null;
};

/** Request status → QueueItem state; the exact word stays in the subtitle when the queue word is broader. */
const QUEUE: Record<string, QueueStatus> = { submitted: 'new', in_progress: 'progress', approved: 'progress', call_needed: 'progress', declined: 'done', done: 'done' };
const BROADER = new Set(['approved', 'call_needed', 'declined']);

/** `/staff/today` — STF-23. In hand-off mode Fresha is the diary; the app shows its own requests. */
export default function Today() {
  const router = useRouter();
  const settings = useSettings();
  const tz = settings.data?.data.clinic.timezone ?? 'America/Vancouver';
  const freeHours = settings.data?.data.settings.freeChangeHours ?? 48;
  // "See the 3 visits" from a closure opens the visits of that clinic day (NG-ST-24 c).
  const raw = useLocalSearchParams<{ date?: string }>().date;
  const date = typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : null;
  const today = useStaffQuery(['today', date ?? ''], date ? `/v1/staff/today?date=${date}` : '/v1/staff/today', todaySchema);
  const d = today.data;
  return (
    <StaffScreen title={t('stf.today')}>
      {date ? (
        <Text variant="caption" tone="inkMuted">
          {clinicDay(`${date}T19:00:00.000Z`, tz)}
        </Text>
      ) : null}
      {d ? (
        <>
          {d.bookingMode === 'handoff' ? <Banner tone="info" title={t('today.handoffTitle')}>
              {t('today.fresha')}
            </Banner> : null}
          {/* R5-STF-7: STF-23 hand-off has no appointments block; it shows only for a real Fresha read-back with visits. */}
          {d.bookingMode !== 'handoff' || (d.synced && d.visits.length > 0) ? (
            <ListGroup header={t('today.appointments', { count: d.visits.length })} footer={d.visits.length || d.bookingMode === 'handoff' ? undefined : t('today.noVisits')}>
              {d.visits.map((v) => (
                // Readable status words, never the raw token; a plain confirmed visit needs none (NG-ST-9).
                <ListRow key={v.id} title={`${clinicTime(v.at, tz)} · ${v.customer}`} subtitle={[v.service, v.professional, visitStatus(v.status)].filter(Boolean).join(' · ')} chevron={false} />
              ))}
            </ListGroup>
          ) : null}
          {/* STF-23 empty: "Nothing waiting" (N-STF-17). */}
          {d.requests.length === 0 ? (
            <EmptyState icon="tray" title={t('today.nothingWaiting')}>
              {t('today.noRequests')}
            </EmptyState>
          ) : null}
          {/* R4-STF-8: no empty requests box under "Nothing waiting". */}
          <ListGroup header={d.requests.length ? t('today.requests', { count: d.requests.length }) : undefined}>
            {d.requests.map((r) => (
              <QueueItem
                key={r.id}
                // R5-STF-8: STF-23 QueueItems: calendar-x for requests, phone + "Call back" when a call is needed.
                icon={r.status === 'call_needed' ? 'phone' : 'calendar-x'}
                title={r.status === 'call_needed' ? t('today.callBack', { name: r.customer }) : `${t(r.type === 'cancel' ? 'req.cancel' : 'req.change')}: ${r.customer}`}
                subtitle={[`${clinicDate(r.visitAt, tz)} ${clinicTime(r.visitAt, tz)}`, BROADER.has(r.status) ? t(`req.status.${r.status}` as 'req.status.done') : null, r.late ? t('today.inside', { hours: freeHours }) : null].filter(Boolean).join(' · ')}
                status={QUEUE[r.status] ?? 'new'}
                since={sinceLabel(r.createdAt)}
                onPress={() => router.push(`/staff/requests/${r.id}` as Href)}
              />
            ))}
          </ListGroup>
        </>
      ) : today.isError ? (
        <Banner
          tone="danger"
          title={t('error.title')}
          action={
            <Button variant="secondary" size="sm" onPress={() => today.refetch()}>
              {t('error.retry')}
            </Button>
          }
        >
          {t('error.body')}
        </Banner>
      ) : (
        <>
          <Text variant="caption" tone="inkMuted">
            {t('today.fresha')}
          </Text>
          <Skeleton lines={4} media={false} />
        </>
      )}
    </StaffScreen>
  );
}
