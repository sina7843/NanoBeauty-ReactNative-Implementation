import { inboxThreadSchema, type InboxThread } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAuth } from '../../../auth/AuthProvider';
import { newIdempotencyKey } from '../../../booking/visits';
import { Badge, Banner, Button, Card, SegmentedControl, Skeleton, Text, TextField, useToast } from '../../../components';
import { t } from '../../../i18n';
import { clinicDate } from '../../../i18n/format';
import { useSettings } from '../../../settings/useSettings';
import { problemText, useStaffQuery } from '../../../staff/api';
import { StaffScreen } from '../../../staff/StaffScreen';

const CHANNELS = ['text', 'email', 'app'] as const;

/** `/staff/inbox/[id]` — STF-30. A reply that didn't go out is shown as failed, never as sent (NTF-10). */
export default function InboxThreadScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const toast = useToast();
  const queryClient = useQueryClient();
  const { session, me } = useAuth();
  const thread = useStaffQuery(['inbox-thread', id], `/v1/staff/inbox/${id}`, inboxThreadSchema, !!id);
  const [message, setMessage] = useState('');
  const [channel, setChannel] = useState<(typeof CHANNELS)[number] | null>(null);
  const [key, setKey] = useState(newIdempotencyKey);
  const [busy, setBusy] = useState(false);
  const [writing, setWriting] = useState(false);
  const m = thread.data;
  const via = channel ?? m?.channel ?? 'text';
  const tz = useSettings().data?.data.clinic.timezone ?? 'America/Vancouver';
  // STF-30 failed: the latest reply didn't go through (N-STF-23).
  const last = m?.replies.at(-1);
  const failed = last?.delivery === 'failed';
  const tone = failed ? 'danger' : m?.status === 'new' ? 'primary' : m?.status === 'in_progress' ? 'warning' : m?.status === 'waiting' ? 'info' : 'success';

  /** "Send by email/text instead": the same reply again on the other channel, with a new idempotency key (R4-STF-5). */
  async function resendBy(next: 'email' | 'text') {
    if (!last) return;
    const done = await call(`/v1/staff/inbox/${id}/replies`, 'POST', { message: last.message, channel: next, idempotencyKey: newIdempotencyKey() });
    if (done) toast({ tone: 'success', message: t(next === 'email' ? 'inbox.sentEmail' : 'inbox.sentText') });
  }

  async function call(path: string, method: 'POST' | 'PUT', body: object) {
    setBusy(true);
    try {
      const next: InboxThread = inboxThreadSchema.parse((await session.authed(path, { method, body })).body);
      queryClient.setQueryData(['staff', 'inbox-thread', id], next);
      queryClient.invalidateQueries({ queryKey: ['staff', 'inbox'] });
      return next;
    } catch (e) {
      toast({ tone: 'danger', message: problemText(e) });
      return null;
    } finally {
      setBusy(false);
    }
  }

  // STF-30 states (N-STF-23): draft (writing), sent (waiting on the client), failed (last reply not delivered), done.
  const view = !m ? null : failed ? 'failed' : m.status === 'done' ? 'done' : m.status === 'waiting' && !writing ? 'sent' : 'draft';
  const footer = m ? (
    <View style={styles.footer}>
      <SegmentedControl label={t('inbox.via')} options={CHANNELS.map((c) => t(`inbox.channel.${c}`))} value={t(`inbox.channel.${via}`)} onChange={(v) => setChannel(CHANNELS.find((c) => t(`inbox.channel.${c}`) === v)!)} />
      {view === 'draft' ? (
        <>
          <TextField label={t('inbox.reply')} value={message} onChangeText={setMessage} multiline maxLength={2000} />
          <Button
            icon="paper-plane-tilt"
            fullWidth
            loading={busy}
            disabled={message.trim().length < 2}
            onPress={async () => {
              const next = await call(`/v1/staff/inbox/${id}/replies`, 'POST', { message: message.trim(), channel: via, idempotencyKey: key });
              if (next) {
                setMessage('');
                setKey(newIdempotencyKey());
                setWriting(false);
              }
            }}
          >
            {t('inbox.send')}
          </Button>
        </>
      ) : view === 'sent' ? (
        <>
          <Button variant="secondary" fullWidth disabled={busy} onPress={() => call(`/v1/staff/inbox/${id}/status`, 'PUT', { status: 'done' })}>
            {t('inbox.markDone')}
          </Button>
          <Button variant="tertiary" fullWidth onPress={() => setWriting(true)}>
            {t('inbox.writeAgain')}
          </Button>
        </>
      ) : view === 'failed' ? (
        last?.channel === 'email' ? (
          <Button variant="secondary" fullWidth loading={busy} onPress={() => resendBy('text')}>
            {t('inbox.byText')}
          </Button>
        ) : m.hasEmail !== false ? (
          <Button variant="secondary" fullWidth loading={busy} onPress={() => resendBy('email')}>
            {t('inbox.byEmail')}
          </Button>
        ) : (
          <Button variant="secondary" fullWidth loading={busy} onPress={() => resendBy('text')}>
            {t('inbox.byText')}
          </Button>
        )
      ) : (
        <Button variant="secondary" fullWidth disabled={busy} onPress={() => call(`/v1/staff/inbox/${id}/status`, 'PUT', { status: 'in_progress' })}>
          {t('inbox.reopen')}
        </Button>
      )}
    </View>
  ) : undefined;

  return (
    <StaffScreen title={t('inbox.thread')} back={{ to: '/staff/inbox', label: t('stf.inbox') }} headerRight={m ? <Badge tone={tone}>{failed ? t('inbox.notSent') : t(`inbox.status.${m.status}`)}</Badge> : undefined} footer={footer}>
      {m ? (
        <>
          <Text variant="body">{`${m.customer} · ${m.topic}`}</Text>
          <Text variant="caption" tone="inkMuted">
            {[t('inbox.askUs'), m.reference, m.about ? t('support.about', { reference: m.about }) : null, t('inbox.prefers', { channel: t(`inbox.channel.${m.channel}`).toLowerCase() }), clinicDate(m.createdAt, tz)].filter(Boolean).join(' · ')}
          </Text>
          {me?.permissions.includes('customers.view') ? (
            <View style={styles.start}>
              <Button variant="tertiary" size="sm" onPress={() => router.push(`/staff/customers/${m.customerId}` as Href)}>
                {t('inbox.openProfile')}
              </Button>
            </View>
          ) : null}
          <Card>
            <Text variant="body">{m.message}</Text>
          </Card>
          {m.replies.map((r) => (
            <Card key={r.id}>
              <Text variant="caption" tone="inkMuted">
                {`${r.by} · ${t(`inbox.channel.${r.channel}`)}`}
              </Text>
              <Text variant="body">{r.message}</Text>
              {r.delivery === 'pending' ? <Banner tone="info" title={t('inbox.pending')} /> : null}
            </Card>
          ))}
          {failed ? (
            <Banner tone="danger" title={t('inbox.notDelivered')}>
              {t(last?.channel === 'email' ? 'inbox.notDeliveredBody.email' : last?.channel === 'app' ? 'inbox.notDeliveredBody.app' : 'inbox.notDeliveredBody')}
            </Banner>
          ) : null}
        </>
      ) : thread.isError ? (
        <Banner tone="danger" title={t('error.title')}>
          {t('error.body')}
        </Banner>
      ) : (
        <Skeleton lines={5} media={false} />
      )}
    </StaffScreen>
  );
}

const styles = StyleSheet.create({ footer: { gap: space['2'], alignSelf: 'stretch' }, start: { alignItems: 'flex-start' } });
