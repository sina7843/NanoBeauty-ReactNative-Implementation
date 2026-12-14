import { balanceHelpResponseSchema } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { SignInGate } from '../../auth/SignInGate';
import { AsyncStatus, Banner, Button, OptionRow, Screen, Skeleton, Text, TextField } from '../../components';
import { newIdempotencyKey } from '../../booking/visits';
import { t } from '../../i18n';
import { centsExact, useWallet } from '../../payments/queries';
import { useSettings } from '../../settings/useSettings';

/** WAL-12 sent: names what the clinic checks ("your gift card"; NG-WP-14). */
const ITEM = { gift_card: 'help.item.gift', package: 'help.item.package', credit: 'help.item.credit', membership: 'help.item.membership', deposit: 'help.item.deposit' } as const;

/** `/wallet/help?id=` — WAL-12 (form, sent; WALT 11). The clinic checks; the balance doesn't change meanwhile. */
export default function BalanceHelp() {
  return (
    <>
      <Stack.Screen options={{ title: t('help.title') }} />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <SignInGate>
          <Form />
        </SignInGate>
      </KeyboardAvoidingView>
    </>
  );
}

function Form() {
  const router = useRouter();
  const { session } = useAuth();
  const reply = useSettings().data?.data.clinic.supportReplyTime ?? null;
  const params = useLocalSearchParams<{ id?: string }>();
  const wallet = useWallet();
  // R4-PAY-9: credit, packages and gift cards (a membership has no balance to check; WAL-12 lists none).
  // F3: a deposit only while unused; an applied or refunded one holds nothing ($0) and isn't a balance to report.
  const owned = wallet.data?.data.instruments.filter((i) => i.role === 'owner' && i.kind !== 'membership' && (i.kind !== 'deposit' || i.balanceCents !== 0)) ?? [];
  const [chosen, setChosen] = useState<string | null>(params.id ?? null);
  const [expected, setExpected] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const [key] = useState(newIdempotencyKey);
  const selected = chosen ?? owned[0]?.id ?? null;
  const sentItem = () => {
    const kind = owned.find((i) => i.id === selected)?.kind;
    return t(kind ? ITEM[kind] : 'help.item.balance');
  };

  async function send() {
    if (expected.trim().length < 3) {
      setError(t('req.error'));
      return;
    }
    if (!selected) return;
    setBusy(true);
    setFailed(false);
    try {
      const res = await session.authed('/v1/wallet/help', { method: 'POST', body: { instrumentId: selected, expected: expected.trim(), idempotencyKey: key } });
      setSent(balanceHelpResponseSchema.parse(res.body).reference);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      // WAL-12 sent keeps its TopBar "Balance help", content `padding: 8px 20px 16px` (R5-DS-8; the board wins over
      // R4-PAY-11's 96, which fits only the headerless PAY-05..08); "Back to Wallet" in the plain footer (R5-DS-2).
      <Screen topInset={false} footerVariant="plain" footer={<Button size="lg" fullWidth onPress={() => router.dismissTo('/wallet')}>{t('help.back')}</Button>}>
        <View style={styles.result}>
          <AsyncStatus state="success" title={t('help.sentTitle')} reference={sent}>
            {reply ? t('help.sentBody', { item: sentItem(), time: reply }) : t('help.sentBodyNoTime', { item: sentItem() })}
          </AsyncStatus>
        </View>
      </Screen>
    );
  }
  // NG-WP-14: a Wallet that can't load shows the error with Try again, not a skeleton forever.
  if (!wallet.data && wallet.isError) {
    return (
      <Screen topInset={false}>
        <Banner
          tone="danger"
          title={t('error.title')}
          action={
            <Button variant="secondary" size="sm" onPress={() => wallet.refetch()}>
              {t('error.retry')}
            </Button>
          }
        >
          {t('error.body')}
        </Banner>
      </Screen>
    );
  }
  if (!wallet.data) {
    return (
      <Screen topInset={false}>
        <Skeleton lines={3} media={false} />
      </Screen>
    );
  }
  return (
    <Screen
      topInset={false}
      footer={
        <Button size="lg" fullWidth loading={busy} disabled={!selected} onPress={send}>
          {t('help.send')}
        </Button>
      }
    >
      {/* WAL-12: title-lg heading and nb-provider radio rows (NG-WP-14, NG-WP-other b). */}
      <Text variant="titleLg" accessibilityRole="header">
        {t('help.which')}
      </Text>
      <View style={styles.list} accessibilityRole="radiogroup">
        {owned.map((i) => {
          // WAL-12 shows cents ("Shows $40.00"); never an empty "Shows ".
          const value = i.sessions ? t('wal.sessionsLeft', { remaining: i.sessions.remaining, total: i.sessions.total }) : i.balanceCents !== null ? centsExact(i.balanceCents) : t('wal.reconciling');
          return (
            <OptionRow
              key={i.id}
              title={i.kind === 'gift_card' && i.last4 ? `${i.label} •••• ${i.last4}` : i.label}
              caption={t('help.shows', { value })}
              selected={selected === i.id}
              onPress={() => setChosen(i.id)}
            />
          );
        })}
      </View>
      <TextField
        label={t('help.expected')}
        value={expected}
        onChangeText={(v) => {
          setExpected(v);
          if (error) setError(undefined);
        }}
        error={error}
        helper={t('privacy.noMedical')}
        maxLength={500}
        multiline
      />
      <Text variant="caption" tone="inkMuted">
        {reply ? t('help.note', { time: reply }) : t('help.noteNoTime')}
      </Text>
      {failed ? (
        <Banner tone="danger" title={t('error.title')}>
          {t('error.body')}
        </Banner>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  result: { paddingTop: space['2'] },
  flex: { flex: 1 },
  list: { gap: space['2'] },
});
