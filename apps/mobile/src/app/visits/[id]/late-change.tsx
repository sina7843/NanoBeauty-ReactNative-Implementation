import { visitRequestSchema, type Visit, type VisitRequest, type VisitsResponse } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { useQueryClient } from '@tanstack/react-query';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { useAuth } from '../../../auth/AuthProvider';
import { AsyncStatus, Banner, Button, ListGroup, ListRow, SegmentedControl, SupportContext, Text, TextField } from '../../../components';
import { VisitGate } from '../../../booking/VisitGate';
import { isLate, newIdempotencyKey, outcomeText } from '../../../booking/visits';
import { hoursLabel } from '../../../content/clinic';
import { t } from '../../../i18n';
import { useIsOnline } from '../../../lib/network';
import { usePrepayStatus } from '../../../payments/prepay';
import { useSettings } from '../../../settings/useSettings';

/**
 * `/visits/[id]/late-change` — VIS-06. Inside the free-change window changes go through the clinic: call/text,
 * or send a request to the clinic queue (BOOK 18). A request never moves or cancels the visit by itself.
 */
export default function LateChange() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <>
      <Stack.Screen options={{ title: t('late.title') }} />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <VisitGate id={id}>{(visit, data, offline) => <Late visit={visit} data={data} offline={offline} />}</VisitGate>
      </KeyboardAvoidingView>
    </>
  );
}

function Late({ visit, data, offline }: { visit: Visit; data: VisitsResponse; offline: boolean }) {
  const router = useRouter();
  // BV-1: held here, not in the composer, so the refetch that fills `openRequest` can't unmount the confirmation.
  const [sent, setSent] = useState<VisitRequest | null>(null);
  const bootstrap = useSettings().data?.data;
  const settings = bootstrap?.settings;
  const hours = settings?.freeChangeHours ?? 48;
  const upcoming = data.upcoming.some((v) => v.id === visit.id);
  const [now] = useState(() => Date.now());
  // NG-BV-3: only a visit inside the free-change window is told it is late and what it would lose. An early visit
  // (VIS-02 "Within 48 hours? Ask the clinic") can still change in Fresha at no charge, or ask here.
  const late = isLate(visit, hours, now);
  // PAYMENT-RULES §5: a full or financed prepayment still unused (the customer's paid-ahead visit) becomes clinic
  // credit: "Your {amount} payment becomes clinic credit". The server's prepay status says which plan it is.
  const prepaid = usePrepayStatus().data?.deposit;
  const paidAhead = !!prepaid && prepaid.status === 'unused' && (prepaid.plan === 'full' || prepaid.plan === 'financed');
  const amount = paidAhead ? prepaid!.amountCAD : visit.depositCAD;
  return (
    <>
      <Text variant="titleLg" accessibilityRole="header">
        {late ? t('late.heading', { hours }) : t('late.early.heading')}
      </Text>
      {/* VIS-06: the late body is default ink (NG-BV-other d). */}
      <Text variant="body" tone={late ? undefined : 'inkMuted'}>
        {late ? t('late.body') : t('late.early.body', { hours })}
      </Text>
      {!late && upcoming ? (
        <Button
          variant="secondary"
          fullWidth
          iconAfter="arrow-square-out"
          disabled={offline}
          onPress={() => router.push(visit.serviceId ? { pathname: '/book/how-it-works', params: { service: visit.serviceId } } : '/book/how-it-works')}
        >
          {t('visit.changeFresha')}
        </Button>
      ) : null}
      {late && settings ? (
        <ListGroup>
          <ListRow icon="calendar-x" title={t('late.ifCancel')} subtitle={outcomeText(settings.lateCancelOutcome, amount, paidAhead)} chevron={false} />
          <ListRow icon="prohibit" title={t('late.ifMiss')} subtitle={outcomeText(settings.noShowOutcome, amount, paidAhead)} chevron={false} />
        </ListGroup>
      ) : null}
      <SupportContext
        topic={t('visit.topic')}
        reference={visit.ref}
        hours={hoursLabel(settings?.clinicHours ?? null) ?? t('sup.hoursPending')}
        response={bootstrap?.clinic.supportReplyTime ? t('sup.replies', { time: bootstrap.clinic.supportReplyTime }) : undefined}
        phone={bootstrap?.clinic.phone ?? null}
        textLine={bootstrap?.clinic.textLine ?? null}
        // NG-BV-12: the question carries the visit reference; SUP-05 Done comes back here.
        onAsk={() => router.push({ pathname: '/support/ask', params: { reference: visit.ref, topic: t('visit.topic'), from: `/visits/${visit.id}/late-change` } })}
        sample={!!settings?.sample}
      />
      {sent ? (
        <AsyncStatus
          state="success"
          title={t('req.sent.title')}
          reference={sent.reference}
          actions={
            <Button size="lg" fullWidth onPress={() => router.back()}>
              {t('ret.done')}
            </Button>
          }
        >
          {t('req.sent.body', { reference: sent.reference })}
        </AsyncStatus>
      ) : !upcoming ? null : visit.openRequest ? (
        <Banner tone="info" title={t('visit.requested.title')}>
          {t(visit.openRequest.type === 'cancel' ? 'visit.requested.cancel' : 'visit.requested.change')}
        </Banner>
      ) : (
        <Composer visit={visit} offline={offline} onSent={setSent} />
      )}
    </>
  );
}

function Composer({ visit, offline, onSent }: { visit: Visit; offline: boolean; onSent: (r: VisitRequest) => void }) {
  const online = useIsOnline();
  const queryClient = useQueryClient();
  const { session } = useAuth();
  const [type, setType] = useState<'change' | 'cancel'>('change');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  // One key per request as written: retrying the same text reuses it (no duplicate in the queue); editing the
  // text or type makes it a new request, so the server never answers with an older message.
  const [idempotencyKey, setIdempotencyKey] = useState(newIdempotencyKey);

  async function send() {
    if (message.trim().length < 3) {
      setError(t('req.error'));
      return;
    }
    setBusy(true);
    setFailed(false);
    try {
      const res = await session.authed(`/v1/visits/${visit.id}/requests`, { method: 'POST', body: { type, message: message.trim(), idempotencyKey } });
      onSent(visitRequestSchema.parse(res.body));
      queryClient.invalidateQueries({ queryKey: ['visits'] });
    } catch {
      setFailed(true); // nothing confirmed as sent; the text stays for a safe retry
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.group}>
      <SegmentedControl
        label={t('req.type')}
        options={[t('req.moveIt'), t('req.cancelIt')]}
        value={type === 'cancel' ? t('req.cancelIt') : t('req.moveIt')}
        onChange={(v) => {
          setType(v === t('req.cancelIt') ? 'cancel' : 'change');
          setIdempotencyKey(newIdempotencyKey());
        }}
      />
      <TextField
        label={t('req.label')}
        placeholder={type === 'cancel' ? t('req.placeholderCancel') : t('req.placeholderChange')}
        value={message}
        onChangeText={(v) => {
          setMessage(v);
          setIdempotencyKey(newIdempotencyKey());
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
      <Button size="lg" fullWidth loading={busy} loadingLabel={t('req.sending')} disabled={offline || online === false} onPress={send}>
        {t('req.send')}
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  group: { gap: space['3'] },
});
