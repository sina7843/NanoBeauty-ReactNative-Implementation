import { matchCaseDetailSchema } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAuth } from '../../../../auth/AuthProvider';
import { Badge, Banner, Button, Card, ListGroup, ListRow, Skeleton, Text, TextField, useToast } from '../../../../components';
import { t } from '../../../../i18n';
import { problemText, useStaffQuery } from '../../../../staff/api';
import { StaffScreen } from '../../../../staff/StaffScreen';
import { useTheme } from '../../../../theme/ThemeProvider';

const VERDICT = { same: ['success', 'match.same'], different: ['warning', 'match.different'], missing: ['warning', 'match.missing'] } as const;

/**
 * `/staff/customers/[id]/match` — STF-28 (match / partial / reject): "Same person?", the Old app / New app table with
 * a Same / Different / Missing badge per row (NG-ST-20), "Match these accounts" disabled while only partly the same,
 * and the "Kept separate" result (N-STF-21). Nothing moves here.
 */
export default function MatchReview() {
  const { id, case: caseId } = useLocalSearchParams<{ id: string; case: string }>();
  const toast = useToast();
  const { colors } = useTheme();
  const { session } = useAuth();
  const detail = useStaffQuery(['match', caseId], `/v1/staff/match-cases/${caseId}`, matchCaseDetailSchema, !!caseId);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState<'confirmed' | 'rejected' | null>(null);
  const m = detail.data;
  const open = m?.status === 'awaiting_clinic';

  async function resolve(outcome: 'confirmed' | 'rejected') {
    setBusy(outcome);
    try {
      await session.authed(`/v1/staff/match-cases/${caseId}/resolve`, { method: 'POST', body: { outcome, reason } });
      await detail.refetch();
    } catch (e) {
      toast({ tone: 'danger', message: problemText(e) });
    } finally {
      setBusy(null);
    }
  }

  return (
    <StaffScreen title={t('match.titleShort')} back={{ to: `/staff/customers/${id}` as Href, label: t('cust.title') }}>
      {m ? (
        <>
          <Text variant="titleMd" accessibilityRole="header">
            {t('match.heading')}
          </Text>
          <Text variant="body" tone="inkMuted">
            {t('match.intro')}
          </Text>
          <Text variant="caption" tone="inkMuted">
            {m.reference}
          </Text>
          {m.oldRecord && m.fields?.length ? (
            <Card padded={false}>
              <View style={[styles.tr, styles.th, { backgroundColor: colors.surfaceMuted }]}>
                <Text variant="caption" strong style={styles.label}> </Text>
                <Text variant="caption" strong style={styles.cell}>{t('match.oldCol')}</Text>
                <Text variant="caption" strong style={styles.cell}>{t('match.newCol')}</Text>
              </View>
              {m.fields.map((f) => {
                const [tone, word] = VERDICT[f.verdict];
                return (
                  <View key={f.field} style={[styles.tr, { borderTopColor: colors.line }]} accessible accessibilityLabel={`${t(`match.field.${f.field}`)}: ${f.old ?? '—'}, ${f.new ?? '—'}, ${t(word)}`}>
                    <Text variant="caption" tone="inkMuted" style={styles.label}>
                      {t(`match.field.${f.field}`)}
                    </Text>
                    <Text variant="caption" style={styles.cell}>
                      {f.old ?? '—'}
                    </Text>
                    <View style={[styles.cell, styles.newCell]}>
                      <Text variant="caption">{f.new ?? '—'}</Text>
                      <Badge tone={tone}>{t(word)}</Badge>
                    </View>
                  </View>
                );
              })}
            </Card>
          ) : m.oldRecord ? (
            <ListGroup header={t('match.old')}>
              <ListRow title={m.oldRecord.name} subtitle={m.oldRecord.phone} chevron={false} />
              {m.oldRecord.items.map((i, n) => (
                <ListRow key={n} title={i.title} value={i.value ?? undefined} chevron={false} />
              ))}
            </ListGroup>
          ) : (
            <Banner tone="info" title={t('match.notConnected')} />
          )}
          {open && m.partial ? (
            <Banner tone="warning" title={t('match.partialTitle')}>
              {t(m.fields?.some((f) => f.field === 'phone' && f.verdict === 'different') ? 'match.partialPhone' : 'match.partialBody')}
            </Banner>
          ) : null}
          {m.status === 'rejected' ? (
            <Banner tone="info" title={t('match.keptTitle')}>
              {t('match.keptBody')}
            </Banner>
          ) : m.status === 'confirmed' ? (
            <Banner tone="success" title={t('match.matchedTitle')}>
              {t('match.noValue')}
            </Banner>
          ) : (
            <Banner tone="info" title={t('match.noValue')} />
          )}
          {open ? (
            <>
              <TextField label={t('match.reason')} value={reason} onChangeText={setReason} maxLength={500} />
              <View style={styles.actions}>
                <Button fullWidth disabled={!!m.partial || reason.trim().length < 3} loading={busy === 'confirmed'} onPress={() => resolve('confirmed')}>
                  {t('match.confirm')}
                </Button>
                <Button variant="tertiary" fullWidth disabled={reason.trim().length < 3} loading={busy === 'rejected'} onPress={() => resolve('rejected')}>
                  {t('match.reject')}
                </Button>
              </View>
            </>
          ) : null}
        </>
      ) : detail.isError ? (
        <Banner tone="danger" title={t('error.title')} action={<Button variant="secondary" size="sm" onPress={() => detail.refetch()}>{t('error.retry')}</Button>}>
          {t('error.body')}
        </Banner>
      ) : (
        <Skeleton lines={5} media={false} />
      )}
    </StaffScreen>
  );
}

const styles = StyleSheet.create({
  actions: { gap: space['2'] },
  tr: { flexDirection: 'row', alignItems: 'center', gap: space['2'], paddingHorizontal: space['3'], paddingVertical: space['2'], borderTopWidth: StyleSheet.hairlineWidth },
  th: { borderTopWidth: 0 },
  label: { width: 64 },
  cell: { flex: 1 },
  newCell: { gap: space['1'], alignItems: 'flex-start' },
});
