import { staffServiceRowSchema, type StaffServiceRow } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { z } from 'zod';
import { useAuth } from '../../../auth/AuthProvider';
import { Banner, Button, Chip, ConfirmDialog, EmptyState, ListGroup, ListRow, SearchField, Skeleton, Text, useToast } from '../../../components';
import { priceLabel } from '../../../booking/summary';
import { t } from '../../../i18n';
import { clinicDate } from '../../../i18n/format';
import { useSettings } from '../../../settings/useSettings';
import { ActionSheet, MoreButton, type SheetAction } from '../../../staff/ActionSheet';
import { problemText, useStaffQuery } from '../../../staff/api';
import { defaultAffects, type ConfirmKind } from '../../../staff/EntityList';
import { PublishState } from '../../../staff/Governance';
import { FooterRow, StaffScreen } from '../../../staff/StaffScreen';
import { startNewService } from '../../../staff/useServiceEditor';

const FILTERS = ['all', 'live', 'draft', 'archived'] as const;
type Filter = (typeof FILTERS)[number];
const FILTER_LABEL = { all: 'stf.all', live: 'stf.live', draft: 'stf.drafts', archived: 'stf.archived' } as const;

/** What archiving a treatment affects, listed in the STF-39 dialog (NG-ST-24 h). */
export function serviceAffects(kind: ConfirmKind, r: Pick<StaffServiceRow, 'bookedVisits'>): string[] {
  if (kind !== 'archive') return defaultAffects(kind);
  const n = r.bookedVisits ?? 0;
  return [...(n ? [t('svc.affects.booked', { count: n })] : []), t('svc.affects.links'), t('svc.affects.packages')];
}

/**
 * `/staff/services` — STF-02: Chip filters, a "More actions" sheet per row (STF-39 archive / restore / delete-draft,
 * D36), and the bottom bar Import list + New (N-STF-2/3/4). "New" opens an unsaved editor (NG-ST-other e).
 */
export default function StaffServices() {
  const router = useRouter();
  // STF-01 FAQ tile: pick a treatment, then edit its FAQ (STF-40).
  const pickFaq = useLocalSearchParams<{ pick?: string }>().pick === 'faq';
  const toast = useToast();
  const queryClient = useQueryClient();
  const { session, me } = useAuth();
  const tz = useSettings().data?.data.clinic.timezone ?? 'America/Vancouver';
  const canPublish = !!me?.permissions.includes('content.publish');
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');
  const list = useStaffQuery(['services', filter, q], `/v1/staff/services?filter=${filter}${q.trim() ? `&q=${encodeURIComponent(q.trim())}` : ''}`, z.array(staffServiceRowSchema));
  const [confirm, setConfirm] = useState<{ kind: ConfirmKind; row: StaffServiceRow } | null>(null);
  const [menu, setMenu] = useState<StaffServiceRow | null>(null);
  const [busy, setBusy] = useState(false);

  async function act() {
    if (!confirm) return;
    setBusy(true);
    try {
      await session.authed(`/v1/staff/services/${confirm.row.id}/${confirm.kind}`, { method: 'POST', body: { version: confirm.row.version } });
      await queryClient.invalidateQueries({ queryKey: ['staff', 'services'] });
    } catch (e) {
      toast({ tone: 'danger', message: problemText(e) });
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  }

  const actionsFor = (r: StaffServiceRow): SheetAction[] =>
    r.state === 'archived' && canPublish
      ? [{ label: t('stf.restore'), icon: 'arrow-counter-clockwise', onPress: () => setConfirm({ kind: 'restore', row: r }) }]
      : r.deletable
        ? [{ label: t('stf.delete'), icon: 'trash', destructive: true, onPress: () => setConfirm({ kind: 'delete', row: r }) }]
        : canPublish && r.state !== 'archived'
          ? [{ label: t('stf.archive'), icon: 'archive', destructive: true, onPress: () => setConfirm({ kind: 'archive', row: r }) }]
          : [];
  const subtitle = (r: StaffServiceRow) =>
    r.state === 'archived' && r.archivedAt
      ? t('svc.archivedRow', { date: clinicDate(r.archivedAt, tz), kept: t('svc.visitsKept', { count: r.keptVisits ?? 0 }) })
      : [r.categoryName, priceLabel(r.price, null), r.hasDraft ? t('stf.edited') : null].filter(Boolean).join(' · ');

  return (
    <StaffScreen
      title={t('stf.services')}
      tabletFooter
      footer={
        pickFaq ? undefined : (
          <FooterRow>
            <Button variant="secondary" icon="file-arrow-up" fullWidth onPress={() => router.push('/staff/import')}>
              {t('stf.importList')}
            </Button>
            <Button
              icon="plus"
              fullWidth
              onPress={() => {
                startNewService();
                router.push('/staff/services/new' as Href);
              }}
            >
              {t('stf.new')}
            </Button>
          </FooterRow>
        )
      }
    >
      <SearchField value={q} onChangeText={setQ} placeholder={t('stf.search')} />
      <View style={styles.chips}>
        {FILTERS.map((f) => (
          <Chip key={f} icon={filter === f ? 'check' : undefined} selected={filter === f} onPress={() => setFilter(f)}>
            {t(FILTER_LABEL[f])}
          </Chip>
        ))}
      </View>
      {pickFaq ? (
        <Text variant="caption" tone="inkMuted">
          {t('svc.pickForFaq')}
        </Text>
      ) : null}
      {list.data ? (
        list.data.length ? (
          <ListGroup>
            {list.data.map((r) => (
              <View key={r.id}>
                <ListRow title={r.name} subtitle={subtitle(r)} onPress={() => router.push((pickFaq ? `/staff/services/${r.id}/faq` : `/staff/services/${r.id}`) as Href)} />
                <View style={styles.rowActions}>
                  <PublishState state={r.state} />
                  {actionsFor(r).length ? <MoreButton name={r.name} onPress={() => setMenu(r)} /> : null}
                </View>
              </View>
            ))}
          </ListGroup>
        ) : (
          <EmptyState icon={q.trim() ? 'magnifying-glass' : 'list-checks'} title={t('stf.nothingHere')} />
        )
      ) : list.isError ? (
        <Banner tone="danger" title={t('error.title')} action={<Button variant="secondary" size="sm" onPress={() => list.refetch()}>{t('error.retry')}</Button>}>
          {t('error.body')}
        </Banner>
      ) : (
        <Skeleton lines={5} media={false} />
      )}
      {filter === 'archived' ? (
        <Text variant="caption" tone="inkMuted">
          {t('stf.restoreNote')}
        </Text>
      ) : null}
      <ActionSheet title={menu?.name ?? null} actions={menu ? actionsFor(menu) : []} onClose={() => setMenu(null)} />
      <ConfirmDialog
        visible={!!confirm}
        kind={confirm?.kind ?? 'archive'}
        item={confirm?.row.name ?? ''}
        affects={confirm ? serviceAffects(confirm.kind, confirm.row) : []}
        loading={busy}
        onConfirm={act}
        onCancel={() => setConfirm(null)}
      />
    </StaffScreen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space['2'] },
  rowActions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space['4'], paddingBottom: space['2'] },
});
