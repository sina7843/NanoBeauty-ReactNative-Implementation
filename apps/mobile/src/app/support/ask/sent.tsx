import { Redirect, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { View } from 'react-native';
import { AsyncStatus, Button, Screen } from '../../../components';
import { t } from '../../../i18n';
import { returnPathParam } from '../../../navigation/headerOptions';
import { useSettings } from '../../../settings/useSettings';

const HOW = { text: 'ask.how.text', email: 'ask.how.email', app: 'ask.how.app' } as const;

/** `/support/ask/sent` — SUP-05. Reached only after the server stored the question and returned a reference. */
export default function AskSent() {
  const router = useRouter();
  const { reference, channel, from } = useLocalSearchParams<{ reference: string; channel: keyof typeof HOW; from?: string }>();
  const reply = useSettings().data?.data.clinic.supportReplyTime ?? null;
  // NG-BV-12: Done returns to where the question started (the visit, the booking check, Get help), else Help.
  const back = returnPathParam(from) ?? '/support';
  const how = t(HOW[channel] ?? HOW.text);
  // Only a server-issued reference shows success; a hand-typed link can't fake a sent question.
  if (!/^SUP-[0-9A-F]{6}$/.test(reference ?? '') || !(channel in HOW)) return <Redirect href="/support" />;
  return (
    <>
      {/* SUP-05: no TopBar; content `padding: 56px 20px 16px` (R5-DS-8). */}
      <Stack.Screen options={{ headerShown: false, gestureEnabled: false }} />
      <Screen
        topInset
        footer={
          <>
            <Button size="lg" fullWidth onPress={() => router.dismissTo(back as never)}>
              {t('ask.done')}
            </Button>
            <Button variant="tertiary" fullWidth onPress={() => router.push('/account/inbox')}>
              {t('ask.openInbox')}
            </Button>
          </>
        }
      >
        <View style={{ paddingTop: 56 }}>
          <AsyncStatus state="success" title={t('ask.sent.title')} reference={reference}>
            {reply ? t('ask.sent.body', { how, time: reply }) : t('ask.sent.bodyNoTime', { how })}
          </AsyncStatus>
        </View>
      </Screen>
    </>
  );
}
