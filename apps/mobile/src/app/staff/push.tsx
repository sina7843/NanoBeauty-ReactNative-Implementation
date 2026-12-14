import { entityRowSchema, pushListSchema, pushMessageSchema, type PushMessage } from '@nano/contracts';
import { radius, space } from '@nano/design-tokens';
import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';
import { z } from 'zod';
import { useAuth } from '../../auth/AuthProvider';
import { newIdempotencyKey } from '../../booking/visits';
import { useCatalog } from '../../content/queries';
import { AsyncStatus, Banner, Button, Chip, Dialog, FormSection, ListGroup, ListRow, Logo, SegmentedControl, Sheet, Skeleton, Text, TextField, useToast } from '../../components';
import { t } from '../../i18n';
import { clinicDateTime, clinicDayTimeShort } from '../../i18n/format';
import { analytics, sizeBand } from '../../lib/analytics';
import { useIsOnline } from '../../lib/network';
import { useSettings } from '../../settings/useSettings';
import { problemText, useStaffQuery } from '../../staff/api';
import { DEFAULT_PUSH_OPENS, validPushOpens } from '../../staff/pushLink';
import { EditorHeader } from '../../staff/EntityEditScreen';
import { FooterRow, StaffScreen, useTwoColumns } from '../../staff/StaffScreen';
import { WallTimeField } from '../../staff/WallTimeField';
import { useTheme } from '../../theme/ThemeProvider';

type When = 'now' | 'schedule';

/**
 * `/staff/push` — STF-35 / TAB-06 (ready, scheduled, sent, noaudience, offline). Audience (everyone who said yes to
 * offers, or past clients of a category), Message with an "Opens" picker, When (Now / Schedule), a notification
 * preview, Save draft + Schedule / Send now (NG-ST-12, N-SEL-14, N-DS-10). A scheduled message can be edited or
 * cancelled (after a confirm) until it goes out; nothing is ever shown as sent before the server says so.
 */
export default function Push() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const { colors } = useTheme();
  const { session } = useAuth();
  const online = useIsOnline();
  const params = useLocalSearchParams<{ opens?: string; title?: string }>();
  const settings = useSettings();
  const tz = settings.data?.data.clinic.timezone ?? 'America/Vancouver';
  const list = useStaffQuery(['push'], '/v1/staff/push', pushListSchema);
  const offers = useStaffQuery(['campaigns', 'list', 'live', ''], '/v1/staff/campaigns?filter=live', z.array(entityRowSchema));
  const catalog = useCatalog();
  const [editing, setEditing] = useState<PushMessage | null>(null);
  const [text, setText] = useState(typeof params.title === 'string' ? params.title.slice(0, 110) : '');
  const [opens, setOpens] = useState(typeof params.opens === 'string' ? params.opens : DEFAULT_PUSH_OPENS);
  const [category, setCategory] = useState<string | null>(null);
  const [when, setWhen] = useState<When>('schedule');
  const [sendAt, setSendAt] = useState<string | null>(null);
  const [dateOk, setDateOk] = useState(true);
  const [picking, setPicking] = useState(false);
  const [cancelling, setCancelling] = useState<PushMessage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [key, setKey] = useState(newIdempotencyKey);
  const [busy, setBusy] = useState<'draft' | 'send' | 'cancel' | null>(null);
  const mode = settings.data?.data.settings.bookingMode;
  const opensOk = validPushOpens(opens, mode);
  const ro = online === false;
  const cols = useTwoColumns() ? 2 : 1;
  const segments = list.data?.segments ?? [];
  const audience = category ? (segments.find((s) => s.categoryId === category)?.count ?? 0) : (list.data?.audience ?? 0);
  const scheduleOk = when === 'now' || (!!sendAt && dateOk);
  const ready = !ro && audience > 0 && text.trim().length >= 5 && opensOk && scheduleOk;
  const latest = list.data?.messages[0];
  const shown = editing ?? (latest && (latest.status === 'scheduled' || latest.status === 'sent') ? latest : null);

  /** "Offer: Halloween glow" / "Treatment: 12D HIFU" / the path itself. */
  const opensLabel = (() => {
    const offer = /^\/offers\/([^/?#]+)/.exec(opens)?.[1];
    if (offer) return t('push.opensOffer', { name: offers.data?.find((o) => o.id === offer)?.name ?? offer });
    const svc = /^\/treatments\/([^/?#]+)/.exec(opens)?.[1];
    if (svc) return t('push.opensTreatment', { name: catalog.data?.data.services.find((s) => s.id === svc)?.name ?? svc });
    return opens === '/home' ? t('push.opensHome') : opens;
  })();

  function startEdit(m: PushMessage) {
    setEditing(m);
    setText(m.text);
    setOpens(m.opens);
    setCategory(m.audienceCategory ?? null);
    setWhen('schedule');
    setSendAt(m.sendAt);
  }

  async function save(draft: boolean) {
    setBusy(draft ? 'draft' : 'send');
    setError(null);
    const scheduled = when === 'schedule';
    const body = { text: text.trim(), opens: opens.trim(), sendAt: scheduled ? sendAt : null, scheduled: !draft && scheduled, audienceCategory: category, draft };
    try {
      const res = editing
        ? await session.authed(`/v1/staff/push/${editing.id}`, { method: 'PUT', body: { ...body, version: editing.version } })
        : await session.authed('/v1/staff/push', { method: 'POST', body: { ...body, idempotencyKey: key } });
      const p = pushMessageSchema.parse(res.body);
      toast({ tone: 'success', message: draft ? t('push.draftSaved') : scheduled ? t('push.scheduledFor', { when: clinicDateTime(p.sendAt, tz), count: p.audienceCount }) : t('push.sendingNow', { count: p.audienceCount }) });
      if (!draft) {
        const offer = /^\/offers\/([^/?]+)/.exec(p.opens)?.[1];
        analytics.track('push_sent', { audience_size_band: sizeBand(p.audienceCount), ...(offer ? { offer_id: offer } : {}) });
      }
      setEditing(draft ? p : null);
      if (!draft) setText('');
      setKey(newIdempotencyKey());
      queryClient.invalidateQueries({ queryKey: ['staff', 'push'] });
    } catch (e) {
      setError(problemText(e));
    } finally {
      setBusy(null);
    }
  }

  async function cancel(m: PushMessage) {
    setBusy('cancel');
    try {
      await session.authed(`/v1/staff/push/${m.id}/cancel`, { method: 'POST', body: { version: m.version } });
      if (editing?.id === m.id) setEditing(null);
      queryClient.invalidateQueries({ queryKey: ['staff', 'push'] });
    } catch (e) {
      toast({ tone: 'danger', message: problemText(e) });
    } finally {
      setBusy(null);
      setCancelling(null);
    }
  }

  const preview = (
    <FormSection title={t('push.preview')}>
      {/* A notification as the phone shows it (TAB-06): the plum app tile, "Nano Beauty · now", the text. */}
      <View style={[styles.note, { backgroundColor: colors.surfaceMuted }]}>
        <View style={styles.tile}>
          <Logo variant="frame" height={32} label="" />
        </View>
        <View style={styles.flex}>
          <Text variant="caption" strong>
            {t('push.previewFrom')}
          </Text>
          <Text variant="caption">{text.trim() || t('push.previewEmpty')}</Text>
        </View>
      </View>
    </FormSection>
  );

  return (
    <StaffScreen
      title={t('push.title')}
      // N-SEL-2: what the message being edited is (Draft / Scheduled), else the composer is a new draft.
      headerRight={<EditorHeader state={editing?.status === 'scheduled' ? 'live' : 'draft'} phase={editing?.status === 'scheduled' ? 'scheduled' : null} />}
      aside={list.data ? preview : null}
      footer={
        list.data ? (
          <FooterRow>
            <Button variant="secondary" fullWidth loading={busy === 'draft'} disabled={ro || text.trim().length < 5 || !opensOk} onPress={() => save(true)}>
              {t('svc.saveDraft')}
            </Button>
            <Button fullWidth loading={busy === 'send'} disabled={!ready} onPress={() => save(false)}>
              {when === 'now' ? t('push.sendNow') : t('push.schedule')}
            </Button>
          </FooterRow>
        ) : undefined
      }
    >
      {list.data ? (
        <>
          {ro ? (
            <Banner tone="offline" title={t('stf.offline')}>
              {t('stf.offlineBody')}
            </Banner>
          ) : null}
          {shown?.status === 'scheduled' && !editing ? (
            <Banner
              tone="info"
              title={t('push.status.scheduled')}
              action={
                <View style={styles.actions}>
                  <Button variant="secondary" size="sm" disabled={ro} onPress={() => startEdit(shown)}>
                    {t('push.edit')}
                  </Button>
                  <Button variant="tertiary" size="sm" disabled={ro} onPress={() => setCancelling(shown)}>
                    {t('push.cancel')}
                  </Button>
                </View>
              }
            >
              {t('push.scheduledBody', { when: clinicDayTimeShort(shown.sendAt, tz), count: shown.audienceCount })}
            </Banner>
          ) : shown?.status === 'sent' && !editing ? (
            <AsyncStatus state="success" title={t('push.sentTitle', { when: clinicDayTimeShort(shown.sendAt, tz) })}>
              {shown.sentCount != null
                ? // Group B "STF-35 sent": failed phones are really tried again (dispatch retry_tokens), so the second sentence is true.
                  [t('push.delivered', { sent: shown.sentCount, count: shown.audienceCount }), shown.retrying ? t('push.retrying', { count: shown.retrying }) : null].filter(Boolean).join(' ')
                : t('push.sending')}
            </AsyncStatus>
          ) : null}
          {editing ? (
            <Banner tone="info" title={editing.status === 'draft' ? t('push.status.draft') : t('push.editing')} />
          ) : null}
          {!audience ? (
            <Banner tone="warning" title={t('push.noAudienceTitle')}>
              {t('push.noAudience')}
            </Banner>
          ) : null}
          <FormSection title={t('push.audienceSection')} summary={t('push.audience', { count: audience })}>
            {segments.length <= 2 ? (
              <SegmentedControl
                label={t('push.audienceSection')}
                options={[t('push.everyone'), ...segments.map((s) => t('push.pastClients', { name: s.name.toLowerCase() }))]}
                value={category ? t('push.pastClients', { name: (segments.find((s) => s.categoryId === category)?.name ?? '').toLowerCase() }) : t('push.everyone')}
                onChange={(v) => setCategory(segments.find((s) => t('push.pastClients', { name: s.name.toLowerCase() }) === v)?.categoryId ?? null)}
              />
            ) : (
              <View style={styles.chips}>
                <Chip selected={!category} onPress={() => setCategory(null)}>
                  {t('push.everyone')}
                </Chip>
                {segments.map((s) => (
                  <Chip key={s.categoryId} selected={category === s.categoryId} onPress={() => setCategory(s.categoryId)}>
                    {t('push.pastClients', { name: s.name.toLowerCase() })}
                  </Chip>
                ))}
              </View>
            )}
            <Text variant="caption" tone="inkMuted">
              {[t('push.people', { count: audience }), t('push.onlyOptedIn')].join(' · ')}
            </Text>
          </FormSection>
          {/* TAB-06: Text | Opens, Send | Send at (R4-DS-3). */}
          <FormSection title={t('push.messageSection')} columns={cols}>
            <TextField label={t('push.text')} value={text} onChangeText={setText} maxLength={110} helper={`${text.length}/110`} disabled={ro} />
            <ListGroup>
              <ListRow title={t('push.opens')} subtitle={opensLabel} value={opensOk ? undefined : t('push.opensInvalidShort')} disabled={ro} onPress={() => setPicking(true)} />
            </ListGroup>
          </FormSection>
          <FormSection title={t('push.whenSection')} columns={cols}>
            <SegmentedControl label={t('push.whenSection')} options={[t('push.now'), t('push.scheduleOption')]} value={when === 'now' ? t('push.now') : t('push.scheduleOption')} onChange={(v) => setWhen(v === t('push.now') ? 'now' : 'schedule')} />
            {when === 'schedule' ? <WallTimeField key={editing?.id ?? 'new'} weekday label={t('push.sendAt')} iso={sendAt} tz={tz} disabled={ro} onChange={setSendAt} onValidity={setDateOk} /> : null}
          </FormSection>
          {error ? (
            <Banner tone="danger" title={t('push.notScheduled')}>
              {error}
            </Banner>
          ) : null}
          <ListGroup header={t('push.history')}>
            {list.data.messages.map((m) => (
              <ListRow
                key={m.id}
                title={m.text}
                subtitle={[t(`push.status.${m.status}`), clinicDateTime(m.sendAt, tz), t('push.people', { count: m.audienceCount })].join(' · ')}
                value={m.status === 'scheduled' || m.status === 'draft' ? t('push.edit') : undefined}
                chevron={m.status === 'scheduled' || m.status === 'draft'}
                onPress={(m.status === 'scheduled' || m.status === 'draft') && !ro ? () => startEdit(m) : undefined}
              />
            ))}
          </ListGroup>
        </>
      ) : list.isError ? (
        <Banner tone="danger" title={t('error.title')} action={<Button variant="secondary" size="sm" onPress={() => list.refetch()}>{t('error.retry')}</Button>}>
          {t('error.body')}
        </Banner>
      ) : (
        <Skeleton lines={4} media={false} />
      )}
      <Modal visible={picking} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setPicking(false)}>
        <View style={[styles.flex, { backgroundColor: colors.surfaceRaised }]}>
          <ScrollView contentContainerStyle={styles.grow}>
            <Sheet title={t('push.opensPick')} onClose={() => setPicking(false)}>
              <ListGroup>
                <ListRow icon="house" title={t('push.opensHome')} onPress={() => (setOpens('/home'), setPicking(false))} />
              </ListGroup>
              {offers.data?.length ? (
                <ListGroup header={t('push.offers')}>
                  {offers.data.map((o) => (
                    <ListRow key={o.id} icon="megaphone" title={o.name} subtitle={o.subtitle ?? undefined} onPress={() => (setOpens(`/offers/${o.id}`), setPicking(false))} />
                  ))}
                </ListGroup>
              ) : null}
              <ListGroup header={t('push.treatments')}>
                {(catalog.data?.data.services ?? [])
                  .filter((s) => s.status === 'live')
                  .map((s) => (
                    <ListRow key={s.id} title={s.name} onPress={() => (setOpens(`/treatments/${s.id}`), setPicking(false))} />
                  ))}
              </ListGroup>
            </Sheet>
          </ScrollView>
        </View>
      </Modal>
      <Dialog
        visible={!!cancelling}
        title={t('push.cancelTitle')}
        confirmLabel={t('push.cancelConfirm')}
        cancelLabel={t('push.keep')}
        destructive
        loading={busy === 'cancel'}
        onConfirm={() => cancelling && cancel(cancelling)}
        onCancel={() => setCancelling(null)}
      >
        <Text variant="body" tone="inkMuted">
          {t('push.cancelBody')}
        </Text>
      </Dialog>
    </StaffScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  grow: { flexGrow: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space['2'] },
  actions: { flexDirection: 'row', gap: space['2'] },
  note: { flexDirection: 'row', gap: space['3'], alignItems: 'center', padding: space['3'], borderRadius: 18 },
  tile: { width: 32, height: 32, borderRadius: radius.sm, overflow: 'hidden' },
});
