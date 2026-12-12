import { handoffStatusSchema, type HandoffStatus } from '@nano/contracts';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Redirect, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { space } from '@nano/design-tokens';
import { ApiError } from '../../api/client';
import { useAuth } from '../../auth/AuthProvider';
import { SignInGate } from '../../auth/SignInGate';
import { AsyncStatus, Button, Card, Icon, Screen, SupportContext, Text } from '../../components';
import { basket } from '../../booking/basket';
import { clearPendingHandoff } from '../../booking/pendingHandoff';
import { hoursLabel } from '../../content/clinic';
import { t } from '../../i18n';
import { HeaderBack } from '../../navigation/HeaderBack';
import { clinicDay, clinicTime, money } from '../../i18n/format';
import { markDepositBooked, usePrepayStatus } from '../../payments/prepay';
import { analytics } from '../../lib/analytics';
import { OLD_LINK_HREF } from '../../navigation/routes';
import { haptics } from '../../platform/haptics';
import { useSettings } from '../../settings/useSettings';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const POLL_MS = 3000;

/**
 * `/book/fresha-return?handoff=` — BKG-09 (checking, confirmed, notyet, notvisible). Every state comes from the
 * server's Fresha evidence (BOOK 16); returning from the browser alone never shows "booked".
 */
export default function FreshaReturn() {
  const { handoff } = useLocalSearchParams<{ handoff?: string }>();
  const { status } = useAuth();
  return (
    <>
      <Stack.Screen options={{ title: '', headerBackVisible: false, headerLeft: () => null, gestureEnabled: false }} />
      {status !== 'signedIn' ? (
        <Screen topInset={false}>
          <SignInGate>{null}</SignInGate>
        </Screen>
      ) : handoff && UUID.test(handoff) ? (
        <Check id={handoff} />
      ) : (
        <Stale />
      )}
    </>
  );
}

/**
 * NG-BV-9: BKG-09 is a full-screen status with no top bar; its one button sits in the fixed bottom bar. "Not yet"
 * keeps a header Back to BKG-08 (board v1.3.1, D-N12-E2).
 */
function StatusScreen({ footer, header = false, children }: { footer?: ReactNode; header?: boolean; children: ReactNode }) {
  return (
    <>
      <Stack.Screen options={{ headerShown: header }} />
      <Screen topInset={!header} footer={footer} footerVariant="plain">
        {children}
      </Screen>
    </>
  );
}

/** Unknown, malformed or someone else's hand-off link: drop it and land on Home with the old-link note. */
function Stale() {
  useEffect(() => {
    clearPendingHandoff();
  }, []);
  return <Redirect href={OLD_LINK_HREF} />;
}

function Check({ id }: { id: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { session } = useAuth();
  const settings = useSettings().data?.data;
  const zone = settings?.clinic.timezone ?? 'America/Vancouver';
  const [opened] = useState(() => Date.now());
  const reported = useRef(false);
  const buzzed = useRef(false);
  const status = useQuery({
    queryKey: ['handoff', id],
    queryFn: async () => handoffStatusSchema.parse((await session.authed(`/v1/bookings/handoffs/${id}`)).body),
    refetchInterval: (q) => ((q.state.data as HandoffStatus | undefined)?.state === 'checking' ? POLL_MS : false),
    retry: (count, error) => !(error instanceof ApiError && error.code === 'not_found') && count < 2,
    gcTime: 0,
  });
  const state = status.data?.state;
  // NANO-16: the deposit lines only for a customer holding an unused deposit (prepay on); otherwise today's copy.
  const prepay = usePrepayStatus().data;
  const deposit = prepay?.state === 'paid' && prepay.deposit?.status === 'unused' ? prepay.deposit : undefined;
  const depositId = deposit?.id;
  // HOM-02 "unbooked" ends once this check confirms a booking made after paying (the only evidence; D-QA-44).
  useEffect(() => {
    if (depositId && (state === 'confirmed' || state === 'notvisible')) void markDepositBooked(queryClient, depositId);
  }, [depositId, state, queryClient]);

  useEffect(() => {
    if (!state || state === 'checking') return;
    // NG-BV-10: "not visible" is booked too — the hand-off is finished either way.
    if (state === 'confirmed' || state === 'notvisible') {
      // Guideline 06: one success haptic, only once Fresha's evidence confirms the booking.
      if (!buzzed.current) haptics.confirmed();
      buzzed.current = true;
      clearPendingHandoff();
      basket.clear();
      queryClient.invalidateQueries({ queryKey: ['visits'] });
    }
    if (reported.current) return;
    reported.current = true;
    analytics.track('handoff_returned', {
      result: state === 'notyet' ? 'not_yet' : state === 'notvisible' ? 'not_visible' : 'confirmed',
      seconds_away: Math.round((Date.now() - opened) / 1000),
    });
  }, [state, queryClient, opened]);

  if (status.error instanceof ApiError && status.error.code === 'not_found') return <Stale />;

  const leave = (to: '/visits' | '/book/fresha') => {
    clearPendingHandoff();
    queryClient.invalidateQueries({ queryKey: ['visits'] });
    router.dismissTo(to);
  };
  const support = (
    <SupportContext
      topic={t('ret.topic')}
      hours={hoursLabel(settings?.settings.clinicHours ?? null) ?? t('sup.hoursPending')}
      response={settings?.clinic.supportReplyTime ? t('sup.replies', { time: settings.clinic.supportReplyTime }) : undefined}
      phone={settings?.clinic.phone ?? null}
      textLine={settings?.clinic.textLine ?? null}
      // NG-BV-12: the question keeps the context and Done returns to this check.
      onAsk={() => router.push({ pathname: '/support/ask', params: { topic: t('ret.topic'), from: `/book/fresha-return?handoff=${id}` } })}
      sample={!!settings?.settings.sample}
    />
  );

  if (state === 'confirmed') {
    const v = status.data!.visit;
    const body = v
      ? v.professional
        ? t('ret.confirmed.body', { date: clinicDay(v.startsAt, zone), time: clinicTime(v.startsAt, zone), pro: v.professional })
        : t('ret.confirmed.bodyNoPro', { date: clinicDay(v.startsAt, zone), time: clinicTime(v.startsAt, zone) })
      : undefined;
    return (
      <StatusScreen
        footer={
          <Button size="lg" fullWidth onPress={() => router.dismissTo('/home')}>
            {t('ret.done')}
          </Button>
        }
      >
        <AsyncStatus state="success" title={t('ret.confirmed.title')} reference={v?.ref}>
          {deposit ? [body, t('ret.deposit.confirmed')].filter(Boolean).join('\n') : body}
        </AsyncStatus>
      </StatusScreen>
    );
  }
  if (state === 'notvisible') {
    const at = status.data!.checkAgainAt;
    return (
      // Fresha confirmed it (success), it just isn't readable yet (BKG-09 notvisible).
      <StatusScreen
        footer={
          <Button size="lg" fullWidth onPress={() => leave('/visits')}>
            {t('ret.goVisits')}
          </Button>
        }
      >
        <AsyncStatus state="success" title={t('ret.notvisible.title')} reference={status.data!.visit?.ref ?? t('ret.freshaRef')}>
          {/* NG-BV-10: without a check time the sentence leaves it out (never "at . "). */}
          {at ? t('ret.notvisible.body', { time: clinicTime(at, zone) }) : t('ret.notvisible.bodyNoTime')}
        </AsyncStatus>
      </StatusScreen>
    );
  }
  // "Not yet" also covers a failed check: no evidence either way, so never "booked" and never "failed".
  if (state === 'notyet' || status.isError) {
    return (
      <StatusScreen
        header
        footer={
          <View style={styles.actions}>
            <Button size="lg" fullWidth icon="arrow-clockwise" loading={status.isFetching} onPress={() => status.refetch()}>
              {t('ret.checkAgain')}
            </Button>
            {deposit ? (
              <Button
                variant="tertiary"
                iconAfter="arrow-square-out"
                fullWidth
                onPress={() => {
                  clearPendingHandoff();
                  router.replace('/book/fresha');
                }}
              >
                {t('ret.deposit.openAgain')}
              </Button>
            ) : null}
          </View>
        }
      >
        {/* v1.3.1 BKG-09 notyet: the TopBar back (caret) returns to BKG-08; swipe/hardware back stay off on the check. */}
        <Stack.Screen
          options={{
            headerLeft: () => <HeaderBack label={t('common.back')} onPress={() => leave('/book/fresha')} />,
          }}
        />
        <AsyncStatus state="timeout" title={t('ret.notyet.title')}>
          {t('ret.notyet.body')}
        </AsyncStatus>
        {deposit ? (
          <Card tone="tint">
            <View style={styles.deposit}>
              <Icon name="wallet" size={20} tone="ink" />
              <Text variant="body" style={styles.flex}>
                {t('ret.deposit.stays', { amount: money(deposit.amountCAD) })}
              </Text>
            </View>
          </Card>
        ) : null}
        {support}
      </StatusScreen>
    );
  }
  return (
    <StatusScreen>
      <AsyncStatus state="pending" title={t('ret.checking.title')}>
        {t('ret.checking.body')}
      </AsyncStatus>
    </StatusScreen>
  );
}

const styles = StyleSheet.create({
  actions: { gap: space['2'] },
  deposit: { flexDirection: 'row', alignItems: 'flex-start', gap: space['3'] },
  flex: { flex: 1 },
});
