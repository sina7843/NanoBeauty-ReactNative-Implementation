import { otpVerifyResponseSchema } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { Redirect, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ApiError, apiRequest } from '../../api/client';
import { useAuth } from '../../auth/AuthProvider';
import { continueSignUp, startCode } from '../../auth/flow';
import { Banner, Button, contentColumn, EmptyState, OTPInput, Text, TextLink } from '../../components';
import { t } from '../../i18n';
import { useSettings } from '../../settings/useSettings';
import { useTheme } from '../../theme/ThemeProvider';

type Params = { challengeId?: string; sentTo?: string; resendAt?: string; phone?: string; reason?: 'expired' | 'limited' };

/** `/auth/code` — AUT-02 (entering, wrong, expired) and AUT-08 (session expired, limited). */
export default function CodeScreen() {
  const params = useLocalSearchParams<Params>();
  const [limited, setLimited] = useState(params.reason === 'limited');
  if (params.reason === 'expired') return <SessionExpired />;
  if (limited) return <Limited />;
  // NG-FE-14: no challenge (bad deep link, lost params) isn't the "too many attempts" pause: ask for a code again.
  if (!params.challengeId) return <Redirect href="/auth/phone" />;
  return <EnterCode params={params as Required<Params>} onLimited={() => setLimited(true)} />;
}

function EnterCode({ params, onLimited }: { params: Required<Params>; onLimited: () => void }) {
  const router = useRouter();
  const { completeSignIn } = useAuth();
  const [challenge, setChallenge] = useState({ id: params.challengeId, sentTo: params.sentTo, resendAt: Date.parse(params.resendAt) });
  const [code, setCode] = useState('');
  const [error, setError] = useState<string>();
  const [network, setNetwork] = useState(false);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const resendIn = Math.max(0, Math.ceil((challenge.resendAt - now) / 1000));

  async function resend(message?: string) {
    const result = await startCode(params.phone);
    if (result.ok) {
      setChallenge({ id: result.challenge.challengeId, sentTo: result.challenge.sentTo, resendAt: Date.parse(result.challenge.resendAvailableAt) });
      setCode('');
      setError(message);
    } else if (result.kind === 'limited') onLimited();
    else if (result.kind === 'network') setNetwork(true);
    else if (result.kind === 'failed') setFailed(true);
    else if (result.kind === 'wait') setError(t('aut.retryIn', { seconds: result.seconds ?? 0 }));
  }

  async function verify(value: string) {
    if (busy) return;
    setBusy(true);
    setNetwork(false);
    setFailed(false);
    try {
      const res = await apiRequest('/v1/auth/otp/verify', { method: 'POST', body: { challengeId: challenge.id, code: value } });
      const session = otpVerifyResponseSchema.parse(res.body);
      continueSignUp(session.next, await completeSignIn(session));
    } catch (e) {
      if (!(e instanceof ApiError)) throw e;
      if (e.code === 'code_wrong') {
        const left = e.info.attemptsLeft ?? 0;
        setError(left === 1 ? t('aut.code.wrongOne') : t('aut.code.wrongMany', { count: left })); // digits kept
      } else if (e.code === 'code_expired') await resend(t('aut.code.expired'));
      else if (e.code === 'rate_limited') onLimited();
      else if (e.code === 'network') setNetwork(true);
      else setFailed(true); // NG-FE-15: a server error, not a lost connection
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={[styles.body, contentColumn]} keyboardShouldPersistTaps="handled">
      <View style={styles.heading}>
        <Text variant="displayMd" accessibilityRole="header">
          {t('aut.code.title')}
        </Text>
        <Text variant="body" tone="inkMuted">
          {t('aut.code.body')}
        </Text>
      </View>
      <OTPInput
        value={code}
        onChange={(next) => {
          setCode(next);
          if (error) setError(undefined);
        }}
        onComplete={verify}
        error={error}
        sentTo={challenge.sentTo}
        resendIn={resendIn}
        onResend={() => resend()}
        disabled={busy}
      />
      {network ? (
        <Banner tone="danger" title={t('aut.phone.networkTitle')}>
          {t('error.body')}
        </Banner>
      ) : null}
      {failed ? (
        <Banner tone="danger" title={t('error.title')}>
          {t('error.body')}
        </Banner>
      ) : null}
      {/* NG-FE-10: back to the one AUT-01 (number still typed), never a second phone screen. */}
      <TextLink onPress={() => (router.canGoBack() ? router.back() : router.replace('/auth/phone'))}>{t('aut.code.otherNumber')}</TextLink>
    </ScrollView>
  );
}

/** AUT-08 expired. */
function SessionExpired() {
  const router = useRouter();
  return (
    <CenteredState>
      <EmptyState icon="lock" title={t('aut.expired.title')}>
        {t('aut.expired.body')}
      </EmptyState>
      <Button size="lg" fullWidth onPress={() => router.replace('/auth/phone')}>
        {t('aut.expired.action')}
      </Button>
    </CenteredState>
  );
}

/** AUT-08 limited: always a way out — the board's button opens SUP-03 (contact the clinic), R4-ENT-4. */
function Limited() {
  const router = useRouter();
  const phone = useSettings().data?.data.clinic.phone ?? null;
  return (
    <CenteredState>
      <EmptyState icon="hourglass-medium" title={t('aut.limited.title')}>
        {t('aut.limited.body')}
      </EmptyState>
      <Button variant="secondary" icon={phone ? 'phone' : 'chat-circle-text'} size="lg" fullWidth onPress={() => router.dismissTo('/support/contact')}>
        {phone ? t('ent.callClinic') : t('aut.limited.contact')}
      </Button>
    </CenteredState>
  );
}

function CenteredState({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();
  return (
    <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={[styles.flex, { backgroundColor: colors.bg }]}>
      {/* AUT-08 has no top bar: a full-screen centred state (NG-FE-other a). */}
      <Stack.Screen options={{ headerShown: false }} />
      <View style={[styles.centered, contentColumn]}>{children}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  body: { gap: space['5'], paddingHorizontal: space['5'], paddingTop: space['2'], paddingBottom: space['6'] },
  heading: { gap: space['2'] },
  centered: { flex: 1, justifyContent: 'center', gap: space['4'], paddingHorizontal: space['5'] },
});
