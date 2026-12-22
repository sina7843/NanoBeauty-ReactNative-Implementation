import { space } from '@nano/design-tokens';
import { Redirect, Stack, useFocusEffect, useRouter } from 'expo-router';
import { useCallback, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { SignInGate } from '../../../auth/SignInGate';
import { AsyncStatus, Banner, Button, Icon, ListGroup, ListRow, Screen, Skeleton, Text } from '../../../components';
import { t } from '../../../i18n';
import { clinicDayTimeShort, moneyExact } from '../../../i18n/format';
import { HeaderBack } from '../../../navigation/HeaderBack';
import { payDepositHref, usePrepay, usePrepayStatus } from '../../../payments/prepay';
import { useSettings } from '../../../settings/useSettings';

/** Staff confirm by hand (usually within 2 business hours): a light poll while the screen is open is plenty. */
const POLL_MS = 15_000;

/**
 * `/pay/etransfer/status` — PAY-11 "e-Transfer status" (NANO-16, D-QA-47). Every state is GET /v1/prepay/status: it
 * polls while the e-Transfer waits for the clinic, re-reads on focus, and NTF-13/14 pushes invalidate it. "Book in
 * Fresha" opens only when the server's gate would (paid, or waiting with gate `none`); BKG-08 still asks the server.
 */
export default function PayEtransferStatus() {
  const router = useRouter();
  return (
    <>
      <Stack.Screen options={{ title: t('pay.ets.title'), headerLeft: () => <HeaderBack label={t('tab.home')} onPress={() => router.dismissTo('/home')} /> }} />
      <SignInGate>
        <Status />
      </SignInGate>
    </>
  );
}

function Result({ children, actions }: { children: ReactNode; actions: ReactNode }) {
  return (
    <Screen topInset={false} footer={<View style={styles.actions}>{actions}</View>}>
      <View style={styles.result}>{children}</View>
    </Screen>
  );
}

function Status() {
  const router = useRouter();
  const { on, gate } = usePrepay();
  const status = usePrepayStatus(POLL_MS);
  const settings = useSettings().data?.data;
  const zone = settings?.clinic.timezone ?? 'America/Vancouver';
  const { refetch } = status;
  useFocusEffect(
    useCallback(() => {
      void refetch();
    }, [refetch]),
  );
  const s = status.data;
  const et = s?.etransfer;
  const book = () => router.dismissTo('/book/fresha');
  const details = (
    <Button variant="tertiary" fullWidth onPress={() => router.push('/pay/etransfer')}>
      {t('pay.ets.details')}
    </Button>
  );

  // Prepay off (or not required any more): today's hand-off.
  if (!on || s?.required === false) return <Redirect href="/book/fresha" />;
  if (!s) {
    return (
      <Screen topInset={false}>
        {status.isError ? (
          <Banner tone="danger" title={t('error.title')} action={<Button variant="secondary" size="sm" onPress={() => status.refetch()}>{t('error.retry')}</Button>}>
            {t('error.body')}
          </Banner>
        ) : (
          <Skeleton lines={4} media={false} />
        )}
      </Screen>
    );
  }

  if (s.state === 'paid') {
    const d = s.deposit;
    return (
      <Result
        actions={
          <>
            <Button size="lg" iconAfter="arrow-square-out" fullWidth onPress={book}>
              {t('pay.deposit.paid.book')}
            </Button>
            <Button variant="tertiary" fullWidth onPress={() => router.dismissTo('/home')}>
              {t('pay.deposit.paid.later')}
            </Button>
          </>
        }
      >
        <AsyncStatus state="success" title={t(d?.plan && d.plan !== 'deposit' ? 'pay.ets.received.titleFull' : 'pay.ets.received.title')} reference={d?.reference}>
          {d ? (
            <Text variant="body" strong>
              {d.method === 'etransfer' ? t('pay.deposit.paid.line', { amount: moneyExact(d.amountCAD), method: t('pay.method.etransfer') }) : moneyExact(d.amountCAD)}
            </Text>
          ) : null}
          {`${d ? '\n' : ''}${t(d?.plan && d.plan !== 'deposit' ? 'pay.full.paid.body' : 'pay.deposit.paid.body')}`}
        </AsyncStatus>
      </Result>
    );
  }

  if (s.state === 'etransfer_not_received') {
    return (
      <Result
        actions={
          <>
            <Button size="lg" fullWidth onPress={() => router.replace(payDepositHref())}>
              {t('pay.ets.payOther')}
            </Button>
            <Button
              variant="tertiary"
              icon="phone"
              fullWidth
              onPress={() => router.push({ pathname: '/support/contact', params: { reference: et?.reference, topic: t('pay.topic') } })}
            >
              {t('pay.ets.contact')}
            </Button>
          </>
        }
      >
        {et?.status === 'expired' ? (
          // NF-86 (D-QA-83, PAYMENT-RULES §4): closed by the expiry job, the money may already be in the clinic's bank, so
          // the screen says what the NTF-14 message says. Staff "Not received" keeps the text below.
          <AsyncStatus state="pending" icon="hourglass-medium" title={t('pay.ets.expired.title')} reference={et.reference}>
            {t('pay.ets.expired.body', { reference: et.reference })}
          </AsyncStatus>
        ) : (
          <AsyncStatus state="failed" title={t('pay.ets.notreceived.title')} reference={et?.reference}>
            {t('pay.ets.notreceived.body')}
          </AsyncStatus>
        )}
      </Result>
    );
  }

  // A code shown but not marked sent yet → back to its details (PAY-10); no e-Transfer at all → pay (PAY-01).
  if (s.state === 'needs_payment') return <Redirect href={et?.status === 'awaiting' ? '/pay/etransfer' : payDepositHref()} />;

  // etransfer_pending: "I've sent it" is never payment (D-QA-47); the gate setting decides whether Fresha opens now.
  const canBook = gate === 'none';
  return (
    <Result
      actions={
        <>
          {canBook ? null : (
            <View style={styles.locked}>
              <Icon name="lock" size={16} tone="inkMuted" />
              <Text variant="caption" tone="inkMuted" style={styles.flex}>
                {t('pay.ets.locked')}
              </Text>
            </View>
          )}
          <Button
            size="lg"
            fullWidth
            icon={canBook ? undefined : 'lock'}
            iconAfter={canBook ? 'arrow-square-out' : undefined}
            disabled={!canBook}
            accessibilityHint={canBook ? undefined : t('pay.ets.locked')}
            onPress={book}
          >
            {t('pay.deposit.paid.book')}
          </Button>
          {details}
        </>
      }
    >
      <AsyncStatus state="pending" title={t('pay.ets.wait.title')} reference={et?.reference}>
        {t('pay.ets.wait.body')}
      </AsyncStatus>
      {canBook ? (
        <Banner tone="info" title={t('pay.ets.continue.title')}>
          {t('pay.ets.continue.body')}
        </Banner>
      ) : null}
      {et ? (
        <ListGroup>
          <ListRow icon="paper-plane-tilt" title={t('pay.method.etransfer')} subtitle={t('pay.ets.to', { email: et.email })} value={moneyExact(et.amountCAD)} chevron={false} />
          {et.sentAt ? <ListRow icon="clock" title={t('pay.ets.sent')} value={clinicDayTimeShort(et.sentAt, zone)} chevron={false} /> : null}
        </ListGroup>
      ) : null}
    </Result>
  );
}

const styles = StyleSheet.create({
  actions: { gap: space['1'] },
  result: { gap: space['4'], paddingTop: space['6'] },
  locked: { flexDirection: 'row', alignItems: 'center', gap: space['2'], paddingBottom: space['1'] },
  flex: { flex: 1 },
});
