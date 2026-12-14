import { meSchema } from '@nano/contracts';
import { radius, space } from '@nano/design-tokens';
import { Redirect, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../auth/AuthProvider';
import { continueSignUp } from '../../auth/flow';
import { useLeaveSignUp } from '../../auth/OnboardingGate';
import { Banner, Button, contentColumn, Dialog, ConsentRow, Text } from '../../components';
import { t } from '../../i18n';
import { HeaderBack } from '../../navigation/HeaderBack';
import { useTheme } from '../../theme/ThemeProvider';

/** AUT-03 — three separate choices; offers is optional and starts unchecked (AUTH 09). */
export default function ConsentsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { status, me, session, refreshMe } = useAuth();
  // AUT-07 "Create a new account" returns here (`setup`): the choices already recorded are shown as they stand, then
  // AUT-04 follows as on the board. A first sign-up starts with every box unticked (AUTH 09).
  const setup = useLocalSearchParams<{ setup?: string }>().setup === '1';
  const recorded = (purpose: string) => setup && !!me?.consents.some((c) => c.purpose === purpose && c.granted);
  const [terms, setTerms] = useState(() => recorded('terms'));
  const [texts, setTexts] = useState(() => recorded('transactional'));
  const [offers, setOffers] = useState(() => recorded('marketing'));
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  // R5-DS-6: Continue stays enabled; pressing it with a required box unticked marks that row (ConsentRow error).
  const [tried, setTried] = useState(false);
  const leave = useLeaveSignUp();
  if (status === 'guest') return <Redirect href="/auth/phone" />;

  async function submit() {
    setTried(true);
    if (!terms || !texts) return;
    setBusy(true);
    setFailed(false);
    try {
      const res = await session.authed('/v1/me/consents', { method: 'POST', body: { terms, transactional: texts, marketing: offers } });
      const next = meSchema.parse(res.body).next;
      const refreshed = await refreshMe();
      // A step still pending is opened by OnboardingGate; only a finished sign-up is steered on to AUT-04 here.
      if (setup && (refreshed?.next ?? next) === 'done') router.replace('/auth/profile');
      else continueSignUp(next, refreshed);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} style={[styles.flex, { backgroundColor: colors.bg }]}>
      {/* R5-AUT-1: the TopBar Back asks "Leave sign-up?" first. */}
      <Stack.Screen options={{ headerLeft: () => <HeaderBack label={t('common.back')} onPress={leave.ask} /> }} />
      <ScrollView contentContainerStyle={[styles.body, contentColumn]}>
        <View style={styles.heading}>
          <Text variant="displayMd" accessibilityRole="header">
            {t('aut.consents.title')}
          </Text>
          <Text variant="body" tone="inkMuted">
            {t('aut.consents.body')}
          </Text>
        </View>
        <View style={[styles.group, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          <ConsentRow
            required
            label={t('aut.consents.terms')}
            linkLabel={t('aut.consents.termsLink')}
            onLink={() => router.push('/legal/terms')}
            checked={terms}
            onChange={setTerms}
            error={tried && !terms ? t('aut.consents.required') : undefined}
          />
          <ConsentRow required label={t('aut.consents.texts')} detail={t('aut.consents.textsDetail')} checked={texts} onChange={setTexts} error={tried && !texts ? t('aut.consents.required') : undefined} />
          <ConsentRow label={t('aut.consents.offers')} detail={t('aut.consents.offersDetail')} checked={offers} onChange={setOffers} />
        </View>
        {failed ? (
          <Banner tone="danger" title={t('error.title')}>
            {t('error.body')}
          </Banner>
        ) : null}
      </ScrollView>
      <View style={[styles.footer, contentColumn]}>
        <Button size="lg" fullWidth loading={busy} onPress={submit}>
          {t('aut.consents.continue')}
        </Button>
      </View>
      <Dialog
        visible={leave.asking}
        title={t('aut.leave.title')}
        confirmLabel={t('aut.leave.confirm')}
        cancelLabel={t('aut.leave.stay')}
        destructive
        onConfirm={leave.leave}
        onCancel={leave.stay}
      >
        {t('aut.leave.body')}
      </Dialog>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  body: { gap: space['4'], paddingHorizontal: space['5'], paddingTop: space['2'], paddingBottom: space['6'] },
  heading: { gap: space['2'] },
  group: { paddingHorizontal: space['4'], paddingVertical: space['1'], borderRadius: radius.md, borderWidth: 1 },
  footer: { paddingHorizontal: space['5'], paddingTop: space['3'], paddingBottom: space['3'] },
});
