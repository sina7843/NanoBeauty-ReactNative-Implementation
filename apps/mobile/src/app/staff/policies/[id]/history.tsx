import { entitySchema } from '@nano/contracts';
import { useLocalSearchParams, type Href } from 'expo-router';
import { Banner, Button, Card, Skeleton, Text } from '../../../../components';
import { t } from '../../../../i18n';
import { clinicDateLong } from '../../../../i18n/format';
import { useSettings } from '../../../../settings/useSettings';
import { useStaffQuery } from '../../../../staff/api';
import { AuditEntry } from '../../../../staff/Governance';
import { StaffScreen } from '../../../../staff/StaffScreen';

/**
 * `/staff/policies/[id]/history` — STF-33 view=history: "{Policy} history", each published version as an audit line,
 * newest first ("Naz published Refund v2 · 12 Sep 2026", with the change note). Its own screen, so native back,
 * swipe-back and predictive back return to the editor.
 */
export default function PolicyHistory() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useStaffQuery(['policies', 'item', id], `/v1/staff/policies/${encodeURIComponent(id ?? '')}`, entitySchema, !!id);
  const tz = useSettings().data?.data.clinic.timezone ?? 'America/Vancouver';
  const title = String(q.data?.draft.title ?? q.data?.live?.title ?? '');
  const history = q.data?.history ?? [];
  return (
    <StaffScreen title={t('stf.policies')} back={{ to: `/staff/policies/${id}` as Href, label: title || t('pol.edit') }}>
      {q.data ? (
        <>
          <Text variant="titleMd" accessibilityRole="header">
            {t('pol.historyTitle', { title })}
          </Text>
          <Card>
            {history.map((h, i) => (
              <AuditEntry key={`${h.at}-${i}`} actor={h.actor} item={`policy:${id}`} itemName={h.action} reason={h.note} time={clinicDateLong(h.at, tz)} last={i === history.length - 1} />
            ))}
          </Card>
        </>
      ) : q.isError ? (
        <Banner
          tone="danger"
          title={t('error.title')}
          action={
            <Button variant="secondary" size="sm" onPress={() => q.refetch()}>
              {t('error.retry')}
            </Button>
          }
        >
          {t('error.body')}
        </Banner>
      ) : (
        <Skeleton lines={4} media={false} />
      )}
    </StaffScreen>
  );
}
