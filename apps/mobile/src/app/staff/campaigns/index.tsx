import { campaignDraftSchema, entitySchema, type EntityRow } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAuth } from '../../../auth/AuthProvider';
import { Button, Chip, Dialog, ListGroup, SegmentedControl, Text, useToast } from '../../../components';
import { t } from '../../../i18n';
import type { SheetAction } from '../../../staff/ActionSheet';
import { problemText } from '../../../staff/api';
import { EntityList, EntityRowView } from '../../../staff/EntityList';
import { groupByMonth } from '../../../staff/readable';
import { StaffScreen } from '../../../staff/StaffScreen';
import { startNewDraft } from '../../../staff/useEntityEditor';

const TEMPLATES = ['halloween', 'canada_day', 'black_friday', 'holidays', 'own'] as const;

/** Calendar view: campaigns grouped by the month they start, in date order (STF-05). */
function Calendar({ rows, more }: { rows: EntityRow[]; more: (r: EntityRow) => void }) {
  const router = useRouter();
  return (
    <>
      {groupByMonth(rows).map(({ month, rows: items }, n) => (
        <ListGroup key={`${month}-${n}`} header={month}>
          {items.map((r) => (
            <EntityRowView key={r.id} row={r} onOpen={() => router.push(`/staff/campaigns/${r.id}` as Href)} onMore={() => more(r)} />
          ))}
        </ListGroup>
      ))}
    </>
  );
}

/**
 * `/staff/campaigns` — STF-05 list and calendar. Each row's "More actions" sheet has Pause / Resume, End now,
 * Duplicate and Archive (view=menu). "New campaign" picks a template, then opens an unsaved STF-06 editor.
 */
export default function Campaigns() {
  const router = useRouter();
  const toast = useToast();
  const queryClient = useQueryClient();
  const { session, me } = useAuth();
  const canPublish = !!me?.permissions.includes('selling.publish');
  const [view, setView] = useState<'list' | 'calendar'>('list');
  const [picking, setPicking] = useState(false);
  const [template, setTemplate] = useState<(typeof TEMPLATES)[number]>('own');
  const [loading, setLoading] = useState(false);
  const [ending, setEnding] = useState<EntityRow | null>(null);

  async function start() {
    setLoading(true);
    try {
      const prefill = campaignDraftSchema.partial().parse((await session.authed(`/v1/staff/campaign-templates/${template}`)).body);
      startNewDraft('campaigns', { ...prefill, template });
      setPicking(false);
      router.push('/staff/campaigns/new' as Href);
    } catch (e) {
      toast({ tone: 'danger', message: problemText(e) });
    } finally {
      setLoading(false);
    }
  }

  async function run(row: EntityRow, action: 'pause' | 'resume' | 'end' | 'duplicate') {
    setLoading(true);
    try {
      const res = await session.authed(`/v1/staff/campaigns/${encodeURIComponent(row.id)}/${action}`, { method: 'POST', body: action === 'duplicate' ? {} : { version: row.version } });
      await queryClient.invalidateQueries({ queryKey: ['staff', 'campaigns'] });
      if (action === 'duplicate') {
        toast({ tone: 'success', message: t('cmp.duplicated') });
        router.push(`/staff/campaigns/${entitySchema.parse(res.body).id}` as Href);
      }
    } catch (e) {
      toast({ tone: 'danger', message: problemText(e) });
    } finally {
      setLoading(false);
      setEnding(null);
    }
  }

  // Lifecycle rows only for a live campaign that hasn't ended; Duplicate for any published one.
  const rowActions = (r: EntityRow): SheetAction[] => {
    const out: SheetAction[] = [];
    const running = r.phase === 'live' || r.phase === 'scheduled' || r.phase === 'paused';
    if (canPublish && running) {
      out.push(r.phase === 'paused' ? { label: t('cmp.resume'), onPress: () => run(r, 'resume') } : { label: t('cmp.pause'), icon: 'pause', onPress: () => run(r, 'pause') });
      out.push({ label: t('cmp.end'), icon: 'stop', onPress: () => setEnding(r) });
    }
    if (r.state !== 'draft') out.push({ label: t('cmp.duplicateTitle'), caption: t('cmp.duplicateCaption'), icon: 'copy', onPress: () => run(r, 'duplicate') });
    return out;
  };

  return (
    <StaffScreen
      title={t('stf.campaigns')}
      tabletFooter
      footer={
        <Button icon="plus" fullWidth onPress={() => setPicking(true)}>
          {t('cmp.new')}
        </Button>
      }
    >
      <EntityList
        plural="campaigns"
        publishPermission="selling.publish"
        showFilters={false}
        searchPlaceholder={t('cmp.search')}
        rowActions={rowActions}
        header={
          <SegmentedControl label={t('cmp.view')} options={[t('cmp.list'), t('cmp.calendar')]} value={view === 'list' ? t('cmp.list') : t('cmp.calendar')} onChange={(v) => setView(v === t('cmp.list') ? 'list' : 'calendar')} />
        }
        render={view === 'calendar' ? (rows, more) => <Calendar rows={rows} more={more} /> : undefined}
      />
      <Dialog visible={picking} title={t('cmp.pickTemplate')} confirmLabel={t('cmp.new')} cancelLabel={t('common.cancel')} loading={loading} onConfirm={start} onCancel={() => setPicking(false)}>
        <View style={styles.chips}>
          {TEMPLATES.map((k) => (
            <Chip key={k} selected={template === k} onPress={() => setTemplate(k)}>
              {t(`cmp.template.${k}`)}
            </Chip>
          ))}
        </View>
        <Text variant="caption" tone="inkMuted">
          {t('cmp.templateHint')}
        </Text>
      </Dialog>
      <Dialog
        visible={!!ending}
        title={t('cmp.endTitle', { name: ending?.name ?? '' })}
        confirmLabel={t('cmp.end')}
        cancelLabel={t('common.cancel')}
        destructive
        loading={loading}
        onConfirm={() => ending && run(ending, 'end')}
        onCancel={() => setEnding(null)}
      >
        <Text variant="body" tone="inkMuted">
          {t('cmp.endBody')}
        </Text>
      </Dialog>
    </StaffScreen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space['2'], marginBottom: space['2'] },
});
