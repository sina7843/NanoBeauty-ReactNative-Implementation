import { attemptSchema } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { SignInGate } from '../../auth/SignInGate';
import { Banner, Button, ListGroup, ListRow, Sheet, Text } from '../../components';
import { t } from '../../i18n';
import { clearPendingPayment, savePendingPayment } from '../../payments/pendingPayment';
import { openAndWaitForReturn } from '../../platform/browser';
import { centsExact, useMethods, useOrder } from '../../payments/queries';
import { useTheme } from '../../theme/ThemeProvider';

/**
 * `/pay/provider` — PAY-03, a sheet over PAY-01 (N-PAY-2). Klarna / Affirm run on their own secure page; the result
 * comes from the provider.
 */
export default function PayProvider() {
  const params = useLocalSearchParams<{ attempt: string; order: string; method: 'klarna' | 'affirm' }>();
  const name = params.method === 'affirm' ? 'Affirm' : 'Klarna';
  const { colors } = useTheme();
  return (
    <View style={{ backgroundColor: colors.surfaceRaised }}>
      <SignInGate>
        <Leave {...params} name={name} />
      </SignInGate>
    </View>
  );
}

function Leave({ attempt, order: orderId, name, method }: { attempt: string; order: string; name: string; method?: string }) {
  const router = useRouter();
  const { session } = useAuth();
  const order = useOrder(orderId).data;
  // What the provider charges for this order (the processing fee included), from the methods PAY-01 already read.
  const charged = useMethods(orderId).data?.methods.find((m) => m.method === method)?.amountCents ?? order?.chargedCents ?? order?.amountCents;
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const status = { pathname: '/pay/status', params: { attempt, order: orderId } } as const;

  async function go() {
    setBusy(true);
    setFailed(false);
    try {
      const a = attemptSchema.parse((await session.authed(`/v1/payments/attempts/${attempt}`)).body);
      // WP-1: opening the provider's page submits the payment, so a relaunch checks it from here on.
      await savePendingPayment({ attemptId: attempt, orderId, startedAt: Date.now() });
      if (a.redirectUrl) await openAndWaitForReturn(a.redirectUrl);
      router.replace(status);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  async function other() {
    await session.authed(`/v1/payments/attempts/${attempt}/cancel`, { method: 'POST', body: {} }).catch(() => undefined);
    await clearPendingPayment();
    router.back();
  }

  // PAY-03 order: body, the order and "nothing is charged" rows (no chevrons), the relaunch caption, then the buttons.
  return (
    <Sheet
      title={t('pay.provider.title', { provider: name })}
      // R4-PAY-3: Close cancels this attempt and goes back to PAY-01, like "Choose another method".
      onClose={other}
      actions={
        <View style={styles.actions}>
          <Button size="lg" fullWidth iconAfter="arrow-square-out" loading={busy} onPress={go}>
            {t('pay.provider.continue', { provider: name })}
          </Button>
          <Button variant="tertiary" fullWidth onPress={other}>
            {t('pay.provider.other')}
          </Button>
        </View>
      }
    >
      <Text variant="body">
        {t('pay.provider.body', { provider: name })}
      </Text>
      <ListGroup>
        {order ? <ListRow icon="package" title={order.title} value={centsExact(charged ?? order.amountCents)} chevron={false} /> : null}
        <ListRow icon="clock" title={t('pay.provider.nothing', { provider: name })} chevron={false} />
      </ListGroup>
      <Text variant="caption" tone="inkMuted">
        {t('pay.provider.closes')}
      </Text>
      {failed ? (
        <Banner tone="danger" title={t('error.title')}>
          {t('error.body')}
        </Banner>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  actions: { gap: space['1'] },
});
