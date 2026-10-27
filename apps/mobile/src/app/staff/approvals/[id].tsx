import { approvalsResponseSchema, type Approval } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { useQueryClient } from '@tanstack/react-query';
import { Redirect, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAuth } from '../../../auth/AuthProvider';
import { Banner, Button, Card, Dialog, Skeleton, TextField } from '../../../components';
import { t } from '../../../i18n';
import { savedAtLabel } from '../../../i18n/format';
import { useSettings } from '../../../settings/useSettings';
import { problemText, useStaffQuery } from '../../../staff/api';
import { ApprovalItem, approvalKind, AuditEntry, PublishConfirmBody } from '../../../staff/Governance';
import { splitDiff } from '../../../staff/readable';
import { StaffScreen } from '../../../staff/StaffScreen';

const ITEM_PATH = { service: 'services', package: 'packages', campaign: 'campaigns', promo: 'promo-codes', professional: 'professionals', policy: 'policies', article: 'support-content', home_layout: null, category: 'taxonomy' } as const;
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * `/staff/approvals/[id]` — STF-09 (review, rejecting) and MOT-07. Inside the card: Request changes + Approve; Approve
 * confirms first ("Publish 12D HIFU?"); rejecting shows "Reason for changes" with Cancel + destructive Send back. After
 * a decision the card stays, its badge changes in place and the result banner explains it (N-STF-11, N-DS-3). Never
 * decide your own submission.
 */
export default function ApprovalDetail() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { session } = useAuth();
  const zone = useSettings().data?.data.clinic.timezone ?? 'America/Vancouver';
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useStaffQuery(['approvals'], '/v1/staff/approvals', approvalsResponseSchema);
  const [reason, setReason] = useState('');
  const [rejecting, setRejecting] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string>();
  /** ST-3: why approve / send back failed, shown in a visible Banner. */
  const [failed, setFailed] = useState<{ title: string; body: string } | null>(null);
  const [busy, setBusy] = useState(false);
  /** The decided item, kept on screen after it leaves the waiting list (MOT-07). */
  const [done, setDone] = useState<{ result: 'published' | 'sentBack'; item: Approval } | null>(null);
  const back = { to: '/staff/approvals' as Href, label: t('appr.title') };

  if (!q.data)
    return (
      <StaffScreen title={t('appr.detail')} back={back}>
        {q.isError ? (
          <Banner tone="danger" title={t('error.title')} action={<Button variant="secondary" size="sm" onPress={() => q.refetch()}>{t('error.retry')}</Button>}>
            {t('error.body')}
          </Banner>
        ) : (
          <Skeleton lines={4} media={false} />
        )}
      </StaffScreen>
    );
  const a = done?.item ?? q.data.waiting.find((x) => x.id === id);
  if (!a) return <Redirect href="/staff/approvals" />;

  async function decide(decision: 'approve' | 'reject') {
    if (!a) return;
    if (decision === 'reject' && reason.trim().length < 3) {
      setError(t('appr.reasonRequired'));
      return;
    }
    setBusy(true);
    setFailed(null);
    try {
      await session.authed(`/v1/staff/approvals/${id}/decide`, { method: 'POST', body: decision === 'approve' ? { decision } : { decision, reason: reason.trim() } });
      setDone({ result: decision === 'approve' ? 'published' : 'sentBack', item: a });
      setConfirming(false);
      await queryClient.invalidateQueries({ queryKey: ['staff'] });
    } catch (e) {
      setConfirming(false);
      setFailed({ title: decision === 'approve' ? t('appr.failed') : t('appr.rejectFailed'), body: problemText(e) });
    } finally {
      setBusy(false);
    }
  }

  const submitter = a.submittedBy.split(' ')[0] ?? a.submittedBy;
  const at = capitalize(savedAtLabel(a.createdAt, zone));
  const locked = !!done || busy;
  return (
    <StaffScreen title={t('appr.detail')} back={back}>
      <ApprovalItem kind={approvalKind(a)} name={a.itemName} summary={a.summary} by={a.submittedBy} at={at} risk={q.data.secondApprover && a.fields.length > 0} result={done?.result}>
        {a.submittedByMe || done ? null : rejecting ? (
          <>
            <TextField label={t('appr.reason')} placeholder={t('appr.reasonPlaceholder')} value={reason} onChangeText={(v) => (setReason(v), setError(undefined))} error={error} multiline maxLength={500} />
            <View style={styles.row}>
              <View style={styles.flex}>
                <Button variant="secondary" fullWidth disabled={locked} onPress={() => (setRejecting(false), setError(undefined))}>
                  {t('common.cancel')}
                </Button>
              </View>
              <View style={styles.flex}>
                <Button variant="destructive" fullWidth loading={busy} disabled={locked} onPress={() => decide('reject')}>
                  {t('appr.reject')}
                </Button>
              </View>
            </View>
          </>
        ) : (
          <View style={styles.row}>
            <View style={styles.flex}>
              <Button variant="secondary" icon="x" fullWidth disabled={locked} onPress={() => setRejecting(true)}>
                {t('appr.requestChanges')}
              </Button>
            </View>
            <View style={styles.flex}>
              <Button icon="check" fullWidth disabled={locked} onPress={() => setConfirming(true)}>
                {t('appr.approve')}
              </Button>
            </View>
          </View>
        )}
      </ApprovalItem>
      {done?.result === 'published' ? (
        <Banner tone="success" title={t('appr.publishedTitle')}>
          {t('appr.publishedBody')}
        </Banner>
      ) : done?.result === 'sentBack' ? (
        <Banner tone="info" title={t('appr.sentBackTitle', { name: submitter })}>
          {t('appr.sentBackBody', { name: submitter })}
        </Banner>
      ) : null}
      {failed ? (
        <Banner tone="danger" title={failed.title}>
          {failed.body}
        </Banner>
      ) : null}
      {a.submittedByMe && !done ? <Banner tone="info" title={t('appr.notYours')} /> : null}
      <Card>
        <AuditEntry actor={submitter} action={t('appr.verbSubmitted')} item={`${a.itemType}:${a.itemId}`} itemName={t('appr.forApproval', { item: a.itemName })} reason={null} time={at} last />
      </Card>
      <Button
        variant="tertiary"
        icon="eye"
        // The Home layout has one screen (STF-34); everything else opens its own item.
        onPress={() =>
          router.push((a.itemType === 'category' ? '/staff/taxonomy' : ITEM_PATH[a.itemType] ? `/staff/${ITEM_PATH[a.itemType]}/${encodeURIComponent(a.itemId)}` : '/staff/home-layout') as Href)
        }
      >
        {t('svc.preview')}
      </Button>
      {done ? (
        <Button fullWidth onPress={() => router.replace('/staff/approvals')}>
          {t('appr.done')}
        </Button>
      ) : null}
      <Dialog
        visible={confirming}
        title={t('svc.publishTitle', { name: a.itemName })}
        confirmLabel={t('svc.publish')}
        cancelLabel={t('common.cancel')}
        loading={busy}
        onCancel={() => setConfirming(false)}
        onConfirm={() => decide('approve')}
      >
        <PublishConfirmBody lines={a.summary.split('\n').filter((l) => !!splitDiff(l))} />
      </Dialog>
    </StaffScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: space['2'] },
});
