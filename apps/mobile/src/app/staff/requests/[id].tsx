import { requestDetailSchema, visitRequestTransitionResultSchema } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { useAuth } from '../../../auth/AuthProvider';
import { AppointmentPass, Badge, Banner, Button, Card, Dialog, ListGroup, ListRow, Skeleton, Text, TextField, useToast } from '../../../components';
import { t } from '../../../i18n';
import { clinicDayTimeShort, clinicTime, savedAtLabel, sinceLabel } from '../../../i18n/format';
import { useSettings } from '../../../settings/useSettings';
import { useStaffQuery, problemText } from '../../../staff/api';
import { AuditEntry } from '../../../staff/Governance';
import { FooterRow, StaffScreen } from '../../../staff/StaffScreen';

type To = 'in_progress' | 'approved' | 'declined' | 'call_needed' | 'done';
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * `/staff/requests/[id]` — STF-24 (pending / done, hand-off / in-app). Hand-off mode: the app can't move a Fresha
 * booking, so staff move it in Fresha and then mark the request done; the customer hears the outcome only then.
 * Layout per the board (N-STF-18): banner "Booked in Fresha", the current booking as an AppointmentPass, a "Request"
 * group, actions in the footer with Mark as done primary; once handled, the audit line says who did what.
 */
export default function RequestDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const toast = useToast();
  const queryClient = useQueryClient();
  const { session } = useAuth();
  const settings = useSettings();
  const tz = settings.data?.data.clinic.timezone ?? 'America/Vancouver';
  const handoff = (settings.data?.data.settings.bookingMode ?? 'handoff') === 'handoff';
  const detail = useStaffQuery(['request', id], `/v1/staff/requests/${id}`, requestDetailSchema, !!id);
  const [busy, setBusy] = useState<To | null>(null);
  const [declining, setDeclining] = useState(false);
  const [calling, setCalling] = useState(false);
  const [closing, setClosing] = useState(false);
  const [reason, setReason] = useState('');
  const r = detail.data;
  const open = r && !['declined', 'done'].includes(r.status);

  async function move(to: To, opts?: { silent?: boolean }) {
    setBusy(to);
    try {
      const res = await session.authed(`/v1/staff/requests/${id}/transition`, {
        method: 'POST',
        body: to === 'declined' ? { to, reason } : { to, ...(opts?.silent ? { silent: true } : {}) },
      });
      // D-QA-34: say whether the client has been told, or will be once Fresha shows the change.
      const result = visitRequestTransitionResultSchema.safeParse(res.body);
      if (handoff && to === 'done' && !opts?.silent && result.success && result.data.customerNotice !== 'none') {
        toast({ tone: 'success', message: t(result.data.customerNotice === 'after_fresha' ? 'req.doneAfterFresha' : 'req.doneTold') });
      }
      await detail.refetch();
      queryClient.invalidateQueries({ queryKey: ['staff', 'today'] });
      setDeclining(false);
      setCalling(false);
      setClosing(false);
    } catch (e) {
      toast({ tone: 'danger', message: problemText(e) });
    } finally {
      setBusy(null);
    }
  }

  const footer = r && open ? (
    <>
      {!handoff && r.status !== 'approved' ? (
        <Button fullWidth loading={busy === 'approved'} onPress={() => move('approved')}>
          {t('req.approve')}
        </Button>
      ) : null}
      {r.freshaUrl ? (
        <Button variant="secondary" fullWidth iconAfter="arrow-square-out" onPress={() => Linking.openURL(r.freshaUrl!)}>
          {t('req.openFresha')}
        </Button>
      ) : null}
      {/* ST-6: in hand-off mode nothing can be moved from here; Mark as done is the main action. */}
      <Button variant={handoff || r.status === 'approved' ? 'primary' : 'secondary'} fullWidth loading={busy === 'done'} onPress={() => move('done')}>
        {t('req.markDone')}
      </Button>
      {r.status !== 'approved' ? (
        <FooterRow>
          <Button variant="secondary" fullWidth onPress={() => setDeclining(true)}>
            {t('req.decline')}
          </Button>
          <Button variant="secondary" icon="phone" fullWidth disabled={r.status === 'call_needed'} onPress={() => setCalling(true)}>
            {t('req.callNeeded')}
          </Button>
        </FooterRow>
      ) : null}
      {handoff ? (
        <Button variant="tertiary" fullWidth onPress={() => setClosing(true)}>
          {t('req.closeSilently')}
        </Button>
      ) : null}
    </>
  ) : undefined;

  return (
    <StaffScreen title={t('req.title')} back={{ to: '/staff/today', label: t('stf.today') }} footer={footer} tabletFooter>
      {r ? (
        <>
          <View style={styles.row}>
            <Badge tone={r.status === 'done' ? 'success' : r.status === 'declined' ? 'neutral' : r.status === 'submitted' ? 'primary' : 'info'}>{t(`req.status.${r.status}`)}</Badge>
            {r.late ? <Badge tone="warning">{t('today.late')}</Badge> : null}
          </View>
          <Text variant="titleLg">{t(r.type === 'cancel' ? 'req.cancel' : 'req.change')}</Text>
          {handoff && open ? (
            <Banner tone="info" title={t('req.handoffTitle')}>
              {t('req.handoff')}
            </Banner>
          ) : null}
          <AppointmentPass
            compact
            eyebrow={t('req.currentBooking')}
            service={r.visit.service}
            date={clinicDayTimeShort(r.visit.at, tz).split(',')[0] ?? ''}
            time={clinicTime(r.visit.at, tz)}
            provider={r.visit.professional ?? undefined}
            status={open ? 'pending' : r.type === 'cancel' && r.status === 'done' ? 'cancelled' : 'confirmed'}
          />
          <ListGroup header={t('req.group')}>
            <ListRow icon="user-circle" title={r.customer.name} subtitle={`${r.customer.phone} · ${t('req.pastVisits', { count: r.customer.pastVisits })}`} chevron={false} />
            <ListRow icon="chat-circle-text" title={`“${r.message}”`} subtitle={t('req.sentAgo', { since: sinceLabel(r.createdAt) })} chevron={false} />
            <ListRow icon="clock" title={r.lateRule} subtitle={r.lateRuleDetail} chevron={false} />
          </ListGroup>
          {r.history?.length && !open ? (
            <Card>
              {r.history.slice(0, 1).map((h) => (
                <AuditEntry key={h.at} actor={h.actor} action={h.action} item={`visit_request:${r.id}`} itemName="" reason={null} time={capitalize(savedAtLabel(h.at, tz))} last />
              ))}
            </Card>
          ) : null}
        </>
      ) : detail.isError ? (
        <Banner tone="danger" title={t('error.title')} action={<Button variant="secondary" size="sm" onPress={() => detail.refetch()}>{t('error.retry')}</Button>}>
          {t('error.body')}
        </Banner>
      ) : (
        <Skeleton lines={5} media={false} />
      )}
      <Dialog
        visible={calling}
        title={t('req.callTitle')}
        confirmLabel={t('req.callNeeded')}
        cancelLabel={t('common.cancel')}
        loading={busy === 'call_needed'}
        onConfirm={() => move('call_needed')}
        onCancel={() => setCalling(false)}
      >
        <Text variant="body" tone="inkMuted">
          {t('req.callBody', { name: r?.customer.name ?? '', phone: r?.customer.phone ?? '' })}
        </Text>
      </Dialog>
      <Dialog
        visible={closing}
        title={t('req.closeSilentlyTitle')}
        confirmLabel={t('req.closeSilentlyConfirm')}
        cancelLabel={t('common.cancel')}
        loading={busy === 'done'}
        onConfirm={() => move('done', { silent: true })}
        onCancel={() => setClosing(false)}
      >
        <Text variant="body" tone="inkMuted">
          {t('req.closeSilentlyBody', { name: r?.customer.name ?? '' })}
        </Text>
      </Dialog>
      <Dialog
        visible={declining}
        title={t('req.decline')}
        confirmLabel={t('req.decline')}
        cancelLabel={t('common.cancel')}
        destructive
        loading={busy === 'declined'}
        onConfirm={() => (reason.trim().length >= 3 ? move('declined') : undefined)}
        onCancel={() => setDeclining(false)}
      >
        <TextField label={t('req.declineReason')} value={reason} onChangeText={setReason} multiline maxLength={500} />
      </Dialog>
    </StaffScreen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space['2'], flexWrap: 'wrap' },
});
