import { supportQuestionResponseSchema } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, StyleSheet, View } from 'react-native';
import { useAuth } from '../../../auth/AuthProvider';
import { carryDraft, setReturnTo, takeDraft } from '../../../auth/flow';
import { Banner, Button, Chip, Screen, SegmentedControl, Skeleton, Text, TextField } from '../../../components';
import { ContentGate } from '../../../content/ContentGate';
import { useSupportHub } from '../../../content/queries';
import { t } from '../../../i18n';
import { returnPathParam } from '../../../navigation/headerOptions';
import { useIsOnline } from '../../../lib/network';
import { useSettings } from '../../../settings/useSettings';
import { analytics } from '../../../lib/analytics';

const CHANNELS = [
  ['text', 'ask.channel.text'],
  ['email', 'ask.channel.email'],
  ['app', 'ask.channel.app'],
] as const;
type Channel = (typeof CHANNELS)[number][0];

/**
 * BV-4: a guest's question survives the sign-in detour (which dismisses this screen). Memory only, never persisted,
 * taken back once the screen reopens, and dropped if sign-in is cancelled (auth/flow.ts, N-TRT-7).
 */
type Draft = { topic: string | null; channel: Channel; message: string };
const DRAFT_HREF = '/support/ask';

/** `/support/ask` — SUP-04 (empty, filled, error, sending). Sending needs a connection and a signed-in customer. */
export default function AskUs() {
  const router = useRouter();
  const online = useIsOnline();
  const { status, session } = useAuth();
  const hub = useSupportHub();
  const reply = useSettings().data?.data.clinic.supportReplyTime ?? null;
  // NG-BV-12: opened from SUP-03 / VIS-06 / BKG-09 with the context; display + send only reference-shaped values.
  const params = useLocalSearchParams<{ reference?: string; topic?: string; from?: string }>();
  const reference = /^[A-Z0-9-]{4,24}$/.test(params.reference ?? '') ? params.reference : undefined;
  const contextTopic = params.topic && params.topic.trim().length > 0 && params.topic.length <= 60 ? capitalise(params.topic.trim()) : null;
  const from = returnPathParam(params.from);
  const [saved] = useState(() => takeDraft<Draft>(DRAFT_HREF));
  const [topic, setTopic] = useState<string | null>(saved?.topic ?? contextTopic);
  const [channel, setChannel] = useState<Channel>(saved?.channel ?? 'text');
  const [message, setMessage] = useState(saved?.message ?? '');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  // One key per question: a retry after a lost response returns the same reference instead of a duplicate.
  const [idempotencyKey] = useState(() => Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12));
  const chosenTopic = topic ?? hub.data?.data.askTopics[0] ?? null;

  async function send() {
    if (message.trim().length < 3) {
      setError(t('ask.error'));
      return;
    }
    if (status !== 'signedIn') {
      carryDraft(DRAFT_HREF, { topic, channel, message } satisfies Draft);
      setReturnTo({ pathname: '/support/ask', params: { ...(reference ? { reference } : {}), ...(contextTopic ? { topic: contextTopic } : {}), ...(from ? { from } : {}) } });
      router.push('/auth/phone');
      return;
    }
    setBusy(true);
    setFailed(false);
    try {
      const res = await session.authed('/v1/support/questions', { method: 'POST', body: { topic: chosenTopic, channel, message: message.trim(), idempotencyKey, ...(reference ? { reference } : {}) } });
      const { reference: sentRef } = supportQuestionResponseSchema.parse(res.body);
      analytics.track('support_contact', { topic: (chosenTopic ?? 'other').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 32), channel });
      router.replace({ pathname: '/support/ask/sent', params: { reference: sentRef, channel, ...(from ? { from } : {}) } });
    } catch {
      setFailed(true); // nothing was sent; the text stays so it can be retried
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Stack.Screen options={{ title: t('ask.title'), headerBackTitle: t('back.help') }} />
      {/* S3: Android is edge-to-edge, so the window no longer resizes for the keyboard; pad on both platforms. KAV pads
          only by the part of the keyboard that overlaps it, so where the window does resize this adds nothing. */}
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <Screen
          topInset={false}
          gap={space['3']}
          footer={
            <Button size="lg" fullWidth loading={busy} loadingLabel={t('ask.sending')} disabled={online === false || !chosenTopic} onPress={send}>
              {t('ask.send')}
            </Button>
          }
        >
          {/* SUP-04: heading title-md, intro a muted caption (NG-BV-other f); no empty "{time}" (N-TRT-5). */}
          <Text variant="titleMd" accessibilityRole="header">
            {t('ask.heading')}
          </Text>
          {reference ? (
            <Text variant="body" strong>
              {t('support.about', { reference })}
            </Text>
          ) : null}
          <Text variant="caption" tone="inkMuted">
            {reply ? t('ask.body', { time: reply }) : t('ask.bodyNoTime')}
          </Text>
          {online === false ? (
            <Banner tone="offline" title={t('offline.title')}>
              {t('offline.banner')}
            </Banner>
          ) : null}
          <ContentGate query={hub} skeleton={<Skeleton lines={2} media={false} />} offlineBanner={false}>
            {(data) => (
              <View style={styles.group}>
                <Text variant="label">{t('ask.topic')}</Text>
                <View style={styles.chips}>
                  {(contextTopic && !data.askTopics.includes(contextTopic) ? [contextTopic, ...data.askTopics] : data.askTopics).map((topicName) => (
                    <Chip key={topicName} selected={chosenTopic === topicName} onPress={() => setTopic(topicName)}>
                      {topicName}
                    </Chip>
                  ))}
                </View>
              </View>
            )}
          </ContentGate>
          <View style={styles.group}>
            <Text variant="label">{t('ask.replyBy')}</Text>
            <SegmentedControl
              label={t('ask.replyBy')}
              options={CHANNELS.map(([, label]) => t(label))}
              value={t(CHANNELS.find(([c]) => c === channel)![1])}
              onChange={(v) => setChannel(CHANNELS.find(([, label]) => t(label) === v)![0])}
            />
          </View>
          <TextField
            label={t('ask.question')}
            placeholder={t('ask.placeholder')}
            value={message}
            onChangeText={(v) => {
              setMessage(v);
              if (error) setError(undefined);
            }}
            error={error}
            maxLength={1000}
            multiline
            helper={t('privacy.noMedical')}
          />
          {failed ? (
            <Banner tone="danger" title={t('error.title')}>
              {t('error.body')}
            </Banner>
          ) : null}
        </Screen>
      </KeyboardAvoidingView>
    </>
  );
}

const capitalise = (v: string) => v.charAt(0).toUpperCase() + v.slice(1);

const styles = StyleSheet.create({
  flex: { flex: 1 },
  group: { gap: space['2'] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space['2'] },
});
