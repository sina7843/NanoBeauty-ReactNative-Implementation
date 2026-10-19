import { formatPhone, normalizePhone } from '@nano/contracts';
import { Redirect, Stack, useRouter } from 'expo-router';
import { space } from '@nano/design-tokens';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAuth } from '../../../auth/AuthProvider';
import { SignInGate } from '../../../auth/SignInGate';
import { Banner, BookingStepper, Button, Card, GiftCard, Screen, Text } from '../../../components';
import { newIdempotencyKey } from '../../../booking/visits';
import { t } from '../../../i18n';
import { clinicDayTime } from '../../../i18n/format';
import { createOrder } from '../../../payments/checkout';
import { GIFT_STEPS, useGiftDraft } from '../../../payments/giftDraft';
import { centsExact } from '../../../payments/queries';
import { useSettings } from '../../../settings/useSettings';
import { useTheme } from '../../../theme/ThemeProvider';

/** `/wallet/gift/review` — WAL-10. Sign-in happens here, before paying; nothing is sent until the payment is confirmed. */
export default function GiftReview() {
  const draft = useGiftDraft();
  if (!draft.design || !draft.amountCents || !draft.recipientName) return <Redirect href="/wallet/gift/design" />;
  return (
    <>
      <Stack.Screen options={{ title: t('gift.title'), headerBackTitle: t('gift.step.recipient') }} />
      <SignInGate>
        <Review />
      </SignInGate>
    </>
  );
}

function Review() {
  const router = useRouter();
  const { session } = useAuth();
  const draft = useGiftDraft();
  const zone = useSettings().data?.data.clinic.timezone ?? 'America/Vancouver';
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  // One key per reviewed gift: a double tap or a retry returns the same order (no second gift).
  const [key] = useState(newIdempotencyKey);
  const phone = normalizePhone(draft.recipientPhone);

  async function pay() {
    setBusy(true);
    setFailed(false);
    try {
      const order = await createOrder(
        session,
        {
          kind: 'gift',
          gift: {
            design: draft.design,
            amountCents: draft.amountCents,
            recipientName: draft.recipientName.trim(),
            recipientPhone: draft.recipientPhone,
            message: draft.message.trim() || null,
            sendAt: draft.sendAt,
          },
        },
        key,
      );
      router.push({ pathname: '/pay/method', params: { order: order.id } });
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen
      topInset={false}
      footer={
        <Button size="lg" fullWidth icon="lock" loading={busy} onPress={pay}>
          {t('gift.pay', { amount: centsExact(draft.amountCents!) })}
        </Button>
      }
    >
      <BookingStepper steps={GIFT_STEPS.map((step) => t(step))} current={3} />
      <GiftCard amount={draft.amountCents! / 100} recipient={draft.recipientName.trim()} design={draft.design!} code={t('gift.preview')} />
      {/* WAL-10: a key/value summary, a hairline, then Total (headline) and the amount (NG-WP-8). */}
      <Card>
        <View style={styles.summary}>
          <SummaryRow label={t('gc.to')} value={t('gift.recipientLine', { name: draft.recipientName.trim(), phone: phone ? formatPhone(phone) : draft.recipientPhone })} />
          {draft.message.trim() ? <SummaryRow label={t('gift.message')} value={`“${draft.message.trim()}”`} /> : null}
          <SummaryRow label={t('gc.sends')} value={draft.sendAt ? t('gift.sendsLater', { date: clinicDayTime(draft.sendAt, zone) }) : t('gift.sendsNow')} />
          <SummaryRow label={t('gift.expiry')} value={t('gift.none')} />
          <Hairline />
          <View style={styles.row} accessible accessibilityLabel={`${t('gift.total')}, ${centsExact(draft.amountCents!)}`}>
            <Text variant="headline" style={styles.flex}>
              {t('gift.total')}
            </Text>
            <Text variant="amount">{centsExact(draft.amountCents!)}</Text>
          </View>
        </View>
      </Card>
      <Text variant="caption" tone="inkMuted">
        {t('gift.howClaim', { name: draft.recipientName })}
      </Text>
      {failed ? (
        <Banner tone="danger" title={t('error.title')}>
          {t('error.body')}
        </Banner>
      ) : null}
    </Screen>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row} accessible accessibilityLabel={`${label}, ${value}`}>
      <Text variant="body" tone="inkMuted">
        {label}
      </Text>
      <Text variant="body" style={styles.value}>
        {value}
      </Text>
    </View>
  );
}

function Hairline() {
  const { colors } = useTheme();
  return <View style={[styles.hairline, { backgroundColor: colors.line }]} />;
}

const styles = StyleSheet.create({
  summary: { gap: 10 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: space['3'] },
  flex: { flex: 1 },
  value: { flex: 1, textAlign: 'right' },
  hairline: { height: 1 },
});
