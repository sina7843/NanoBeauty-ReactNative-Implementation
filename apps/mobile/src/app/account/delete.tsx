import { deletionStatusSchema, otpStartResponseSchema, type DeletionPreview, type OtpStartResponse } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { Stack, useFocusEffect, useRouter } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import { useCallback, useEffect, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CodeStep } from '../../account/CodeStep';
import { forgetDeletionToken, loadDeletionToken, saveDeletionToken, useDeletionPreview, useDeletionStatus } from '../../account/queries';
import { useAuth } from '../../auth/AuthProvider';
import { SignInGate } from '../../auth/SignInGate';
import { AsyncStatus, Badge, Banner, Button, Screen, Skeleton, Text } from '../../components';
import { t } from '../../i18n';
import { clinicDate, money } from '../../i18n/format';
import { analytics } from '../../lib/analytics';
import { useIsOnline } from '../../lib/network';
import { useSettings } from '../../settings/useSettings';
import { useTheme } from '../../theme/ThemeProvider';

/**
 * `/account/delete` — ACC-08 explanation → ACC-09 identity check → ACC-10 requested / completed (AUTH 06, PRIV 04).
 * The status comes from the server; the app never claims the account is gone before the server says so.
 */
export default function DeleteAccount() {
  const [token, setToken] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    loadDeletionToken().then(setToken);
  }, []);
  return (
    <>
      <Stack.Screen options={{ title: t('del.title'), headerBackTitle: t('back.privacy') }} />
      {token === undefined ? null : token ? <Status token={token} /> : <Gate onRequested={setToken} />}
    </>
  );
}

function Gate({ onRequested }: { onRequested: (token: string) => void }) {
  const { status } = useAuth();
  return status === 'signedIn' ? (
    <Flow onRequested={onRequested} />
  ) : (
    <Screen topInset={false}>
      <SignInGate>{null}</SignInGate>
    </Screen>
  );
}

function Flow({ onRequested }: { onRequested: (token: string) => void }) {
  const router = useRouter();
  const online = useIsOnline();
  const { session, signOut } = useAuth();
  const preview = useDeletionPreview();
  const [challenge, setChallenge] = useState<OtpStartResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [leaving, setLeaving] = useState(false);
  // N-ACC-15: ACC-09 is a step of this route, so Back (header, swipe, Android) returns to the explanation (ACC-08).
  usePreventRemove(!!challenge, () => setChallenge(null));
  // "Keep my account" leaves the flow once the code step has closed (so the guard above doesn't catch it).
  useEffect(() => {
    if (leaving && !challenge) router.back();
  }, [leaving, challenge, router]);

  async function start() {
    setBusy(true);
    setFailed(false);
    try {
      setChallenge(otpStartResponseSchema.parse((await session.authed('/v1/me/deletion/start', { method: 'POST', body: {} })).body));
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  if (challenge) {
    return (
      <>
      {/* R4-ACC-4: ACC-09's back reads "Back" (to ACC-08). */}
      <Stack.Screen options={{ headerBackTitle: t('common.back') }} />
      <CodeStep
          initial={challenge}
          resend={() => session.authed('/v1/me/deletion/start', { method: 'POST', body: {} })}
          confirm={async (challengeId, code) => {
            const res = await session.authed('/v1/me/deletion', { method: 'POST', body: { challengeId, code } });
            const status = deletionStatusSchema.parse(res.body);
            await saveDeletionToken(status.token);
            analytics.track('account_deletion_requested', { route: 'app' });
            // R4-ACC-2: switch to ACC-10 first, so the sign-in gate never flashes while the device signs out.
            onRequested(status.token);
            // The server has already ended every session; this clears the device (tokens, private caches).
            await signOut();
          }}
          describe={(e) => (e.code === 'conflict' ? t('del.lastOwner') : undefined)}
          submit={{
            label: t('del.confirm'),
            variant: 'destructive',
            // ACC-09: the code in the content, "Delete my account" + "Keep my account" in the pinned footer (N-ACC-14).
            layout: (field, button) => (
              <Screen
                topInset={false}
                footerVariant="plain"
                footer={
                  <View style={styles.footer}>
                    {button}
                    <Button
                      variant="tertiary"
                      fullWidth
                      onPress={() => {
                        setChallenge(null);
                        setLeaving(true);
                      }}
                    >
                      {t('del.keep')}
                    </Button>
                  </View>
                }
              >
                <Text variant="titleLg" accessibilityRole="header">
                  {t('del.confirmHeading')}
                </Text>
                <Text variant="body" tone="inkMuted">
                  {t('del.confirmBody', { sentTo: challenge.sentTo })}
                </Text>
                {field}
              </Screen>
            ),
          }}
        />
      </>
    );
  }

  if (!preview.data) {
    return (
      <Screen topInset={false}>
        {preview.isError ? (
          <Banner tone="danger" title={t('error.title')} action={<Button variant="secondary" size="sm" onPress={() => preview.refetch()}>{t('error.retry')}</Button>}>
            {t('error.body')}
          </Banner>
        ) : (
          <Skeleton lines={4} media={false} />
        )}
      </Screen>
    );
  }
  return (
    // ACC-08: "Talk to the clinic first" (secondary) stays in the content; the destructive "Continue to delete" is the
    // large action in the pinned footer (N-ACC-14).
    <Screen
      topInset={false}
      footerVariant="plain"
      footer={
        <Button variant="destructive" size="lg" fullWidth loading={busy} disabled={online === false} onPress={start}>
          {t('del.continue')}
        </Button>
      }
    >
      <Explain preview={preview.data} />
      {failed ? (
        <Banner tone="danger" title={t('error.title')}>
          {t('error.body')}
        </Banner>
      ) : null}
      <Button variant="secondary" icon="chat-circle-text" fullWidth onPress={() => router.push({ pathname: '/support/contact', params: { topic: t('del.title') } })}>
        {t('del.talk')}
      </Button>
    </Screen>
  );
}

/** ACC-08: what happens, from the person's own data and the server's deletion plan. */
function Explain({ preview }: { preview: DeletionPreview }) {
  const zone = useSettings().data?.data.clinic.timezone ?? 'America/Vancouver';
  const { upcomingVisits: v } = preview;
  const warn = Boolean(v.count || preview.balances.length);
  return (
    <>
      {/* "Before you go" once: as the Banner title when there is something to warn about, else as the heading (WP-24). */}
      {warn ? null : (
        <Text variant="displayMd" accessibilityRole="header">
          {t('del.before')}
        </Text>
      )}
      {warn ? (
        <Banner tone="warning" title={t('del.before')}>
          {[
            v.count && v.next ? (v.count === 1 ? t('del.visitsOne', { date: clinicDate(v.next, zone) }) : t('del.visitsMany', { count: v.count, date: clinicDate(v.next, zone) })) : '',
            v.count ? t('del.visitsNote') : '',
            ...preview.balances.map((b) => (b.amountCAD > 0 ? t('del.balance', { amount: money(b.amountCAD), label: b.label }) : t('del.sessionsLeft', { label: b.label }))),
          ]
            .filter(Boolean)
            .join(' ')}
        </Banner>
      ) : null}
      {preview.sample ? <Badge tone="sample">{t('badge.sample')}</Badge> : null}
      {/* R5-ACC-6: each part of the server's plan is a headline + one paragraph (ACC-08); empty parts are left out. */}
      {(
        [
          ['del.whatDelete', preview.delete],
          ['del.whatDeidentify', preview.deidentify],
          ['del.whatRetain', preview.retain],
        ] as const
      ).map(([key, lines]) =>
        lines.length ? (
          <View key={key} style={styles.part}>
            <Text variant="headline" accessibilityRole="header">
              {t(key)}
            </Text>
            <Text variant="body" tone="inkMuted">
              {lines.map((line) => (/[.!?]$/.test(line) ? line : `${line}.`)).join(' ')}
            </Text>
          </View>
        ) : null,
      )}
      <Text variant="caption" tone="inkMuted">
        {t('del.grace', { days: preview.graceDays })}
      </Text>
    </>
  );
}

/** ACC-10 (requested, completed) — and cancelled, if the person signed back in and kept the account. */
function Status({ token }: { token: string }) {
  const router = useRouter();
  const { colors } = useTheme();
  const status = useDeletionStatus(token);
  const days = useSettings().data?.data.settings.deletionGraceDays ?? 30;
  const s = status.data;
  const finished = s?.status === 'completed' || s?.status === 'cancelled';
  const done = useCallback(async () => {
    if (finished || status.isError) await forgetDeletionToken();
    router.dismissTo('/home');
  }, [finished, status.isError, router]);
  // N-ACC-15: Android hardware / predictive Back acts like "Done" (leaves to Home), never back to the signed-out steps.
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        void done();
        return true;
      });
      return () => sub.remove();
    }, [done]),
  );
  const action = (
    <Button variant="secondary" fullWidth onPress={done}>
      {t('del.done')}
    </Button>
  );
  const body = !s ? (
    status.isError ? (
      <AsyncStatus state="failed" title={t('error.title')} actions={action}>
        {t('error.body')}
      </AsyncStatus>
    ) : (
      <Skeleton lines={3} media={false} />
    )
  ) : s.status === 'completed' ? (
    <AsyncStatus state="success" title={t('del.completedTitle')} reference={s.reference} actions={action}>
      {t('del.completedBody')}
    </AsyncStatus>
  ) : s.status === 'cancelled' ? (
    <AsyncStatus state="success" title={t('del.cancelledTitle')} reference={s.reference} actions={action}>
      {t('del.cancelledBody')}
    </AsyncStatus>
  ) : (
    <AsyncStatus state="success" title={t('del.requestedTitle')} reference={s.reference} actions={action}>
      {t('del.requestedBody', { days })}
    </AsyncStatus>
  );
  // ACC-10: a full-screen status, centred, with only "Done" (secondary); no header or back gesture to the signed-out
  // screens behind it (N-ACC-15).
  return (
    <>
      <Stack.Screen options={{ headerShown: false, gestureEnabled: false }} />
      <SafeAreaView style={[styles.status, { backgroundColor: colors.bg }]}>{body}</SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  footer: { gap: space['1'] },
  part: { gap: space['2'] },
  status: { flex: 1, justifyContent: 'center', paddingHorizontal: space['5'] },
});
