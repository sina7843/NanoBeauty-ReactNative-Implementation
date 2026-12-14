import { approvalsResponseSchema } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { useRouter, type Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Banner, Button, Card, EmptyState, Skeleton, Text } from '../../../components';
import { t } from '../../../i18n';
import { savedAtLabel } from '../../../i18n/format';
import { useAuth } from '../../../auth/AuthProvider';
import { useSettings } from '../../../settings/useSettings';
import { useStaffQuery } from '../../../staff/api';
import { ApprovalItem, approvalKind, AuditEntry } from '../../../staff/Governance';
import { fieldLabel, fieldValue } from '../../../staff/readable';
import { StaffScreen } from '../../../staff/StaffScreen';
import { FocusPressable } from '../../../components/press';

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * `/staff/approvals` — STF-08 (waiting, empty): ApprovalItem cards (kind, change, "Submitted by Maria · Today 09:12",
 * "Second approval") and "Recently published" as an AuditEntry timeline (N-STF-10). The queue holds Editors'
 * submissions and, with a second approver on, Owners' price changes (D35).
 */
export default function Approvals() {
  const router = useRouter();
  const q = useStaffQuery(['approvals'], '/v1/staff/approvals', approvalsResponseSchema);
  const { me } = useAuth();
  const zone = useSettings().data?.data.clinic.timezone ?? 'America/Vancouver';
  return (
    <StaffScreen title={t('appr.title')}>
      {!q.data ? (
        q.isError ? (
          <Banner tone="danger" title={t('error.title')} action={<Button variant="secondary" size="sm" onPress={() => q.refetch()}>{t('error.retry')}</Button>}>
            {t('error.body')}
          </Banner>
        ) : (
          <Skeleton lines={4} media={false} />
        )
      ) : (
        <>
          {!q.data.secondApprover ? (
            <Banner
              tone="info"
              title={t('appr.offTitle')}
              action={
                me?.permissions.includes('rules.manage') ? (
                  <Button variant="secondary" size="sm" onPress={() => router.push('/staff/settings/rules')}>
                    {t('appr.openRules')}
                  </Button>
                ) : undefined
              }
            >
              {t('appr.offBodyRules')}
            </Banner>
          ) : null}
          {q.data.waiting.length ? (
            <View style={styles.group}>
              <Text variant="overline" tone="inkMuted" accessibilityRole="header">
                {t(q.data.secondApprover ? 'appr.waitingSecond' : 'appr.waiting', { count: q.data.waiting.length })}
              </Text>
              {q.data.waiting.map((a) => (
                <FocusPressable key={a.id} accessibilityRole="button" accessibilityLabel={`${a.itemName}, ${a.summary}`} onPress={() => router.push(`/staff/approvals/${a.id}` as Href)}>
                  <ApprovalItem
                    kind={approvalKind(a)}
                    name={a.itemName}
                    summary={a.summary}
                    by={a.submittedBy}
                    at={capitalize(savedAtLabel(a.createdAt, zone))}
                    risk={q.data.secondApprover && a.fields.length > 0}
                  />
                </FocusPressable>
              ))}
            </View>
          ) : q.data.recent.length ? null : (
            // R4-STF-13: only when nothing is waiting and nothing was published recently (STF-08 off shows the timeline).
            <EmptyState icon="check-circle" title={t('appr.empty')} />
          )}
          {q.data.recent.length ? (
            <View style={styles.group}>
              <Text variant="overline" tone="inkMuted" accessibilityRole="header">
                {t('appr.recent')}
              </Text>
              <Card>
                {q.data.recent.map((r, i) => (
                  // R5-STF-3: what changed ("published · 12D HIFU price $320 → $250"), or the item, or "archived PRP Hair Treatment".
                  <AuditEntry
                    key={`${r.item}-${r.at}`}
                    actor={r.by}
                    action={t(r.action === 'archived' ? 'appr.verbArchived' : 'appr.verbPublished')}
                    item={r.item}
                    itemName={r.change ? '' : r.itemType === 'campaign' || r.itemType === 'package' ? t(`appr.the.${r.itemType}`, { name: r.item }) : r.item}
                    field={r.change ? `${r.item} ${fieldLabel(r.change.field).toLowerCase()}` : null}
                    from={r.change ? fieldValue(r.change.field, r.change.oldValue, zone) : undefined}
                    to={r.change ? fieldValue(r.change.field, r.change.newValue, zone) : undefined}
                    reason={null}
                    time={capitalize(savedAtLabel(r.at, zone))}
                    last={i === q.data!.recent.length - 1}
                  />
                ))}
              </Card>
            </View>
          ) : null}
        </>
      )}
    </StaffScreen>
  );
}

const styles = StyleSheet.create({
  group: { gap: space['2'] },
});
