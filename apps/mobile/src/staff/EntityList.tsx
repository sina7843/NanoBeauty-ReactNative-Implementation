import { entityRowSchema, type EntityRow, type Permission } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter, type Href } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { z } from 'zod';
import { useAuth } from '../auth/AuthProvider';
import { Banner, Button, Chip, ConfirmDialog, EmptyState, ListGroup, ListRow, SearchField, Skeleton, Text, useToast, type IconName } from '../components';
import { t } from '../i18n';
import { ActionSheet, MoreButton, type SheetAction } from './ActionSheet';
import { problemText, useStaffQuery } from './api';
import { DEFAULT_FILTERS, type ListFilter } from './filters';
import { PublishState } from './Governance';
import type { EntityPlural } from './useEntityEditor';
import { affectsFor } from './affects';

/** Copy for a list's empty state (STF-15 "No packages yet", N-SEL-4). */
export type ListEmpty = { icon?: IconName; title: string; body?: string };
export type ConfirmKind = 'archive' | 'restore' | 'delete';

/**
 * STF-05/15/19/21/33 lists: Chip filters, search, open, and a "More actions" sheet per row (N-STF-3) leading to the
 * STF-39 archive / restore / delete-draft confirm (D36). The create button is the screen's footer (N-STF-4).
 */
export function EntityList({
  plural,
  basePath,
  publishPermission,
  archivable = true,
  showFilters = archivable,
  header,
  render,
  filters = DEFAULT_FILTERS,
  searchPlaceholder,
  empty,
  archivedNote,
  footnote,
  rowActions,
  affects,
}: {
  plural: EntityPlural;
  /** App route when it differs from the API name (STF-10 articles live at /staff/support-content). */
  basePath?: string;
  publishPermission: Permission;
  archivable?: boolean;
  /** STF-05 has no status filter, only List / Calendar (N-STF-2). */
  showFilters?: boolean;
  header?: ReactNode;
  /** Replaces the plain list (campaign calendar view); `more` opens a row's action sheet. */
  render?: (rows: EntityRow[], more: (row: EntityRow) => void) => ReactNode;
  /** Per-screen filter chips (ST-21); the default is All / Live / Draft / Archived. */
  filters?: ListFilter[];
  searchPlaceholder?: string;
  empty?: ListEmpty;
  /** Caption under the archived view (STF-15: owners keep using an archived package). */
  archivedNote?: string;
  /** Caption under the other views (STF-21: what Paused means). */
  footnote?: string;
  /** Extra sheet rows before Archive (campaigns: Pause, End now, Duplicate). */
  rowActions?: (row: EntityRow) => SheetAction[];
  /** What an archive / restore affects, listed in the STF-39 dialog (NG-ST-24 h). */
  affects?: (kind: ConfirmKind, row: EntityRow) => string[];
}) {
  const router = useRouter();
  const toast = useToast();
  const queryClient = useQueryClient();
  const { session, me } = useAuth();
  const canPublish = !!me?.permissions.includes(publishPermission);
  const [filter, setFilter] = useState<ListFilter>(filters[0]!);
  const [q, setQ] = useState('');
  const list = useStaffQuery([plural, 'list', filter.server, q], `/v1/staff/${plural}?filter=${filter.server}${q.trim() ? `&q=${encodeURIComponent(q.trim())}` : ''}`, z.array(entityRowSchema));
  const rows = list.data && filter.keep ? list.data.filter(filter.keep) : list.data;
  const [confirm, setConfirm] = useState<{ kind: ConfirmKind; row: EntityRow } | null>(null);
  const [menu, setMenu] = useState<EntityRow | null>(null);
  const [busy, setBusy] = useState(false);

  async function act() {
    if (!confirm) return;
    setBusy(true);
    try {
      await session.authed(`/v1/staff/${plural}/${encodeURIComponent(confirm.row.id)}/${confirm.kind}`, { method: 'POST', body: { version: confirm.row.version } });
      await queryClient.invalidateQueries({ queryKey: ['staff', plural] });
    } catch (e) {
      // The server's own sentence ("Customers have seen this: archive it instead."), not a version conflict (ST-8).
      toast({ tone: 'danger', message: problemText(e) });
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  }

  /** The row's sheet: lifecycle extras, then the one D36 action the role and state allow. */
  const actionsFor = (r: EntityRow): SheetAction[] => {
    const out = [...(rowActions?.(r) ?? [])];
    if (archivable && r.state === 'archived' && canPublish) out.push({ label: t('stf.restore'), icon: 'arrow-counter-clockwise', onPress: () => setConfirm({ kind: 'restore', row: r }) });
    else if (r.deletable) out.push({ label: t('stf.delete'), icon: 'trash', destructive: true, onPress: () => setConfirm({ kind: 'delete', row: r }) });
    else if (archivable && canPublish && r.state !== 'archived') out.push({ label: t('stf.archive'), icon: 'archive', destructive: true, onPress: () => setConfirm({ kind: 'archive', row: r }) });
    return out;
  };
  const open = (r: EntityRow) => router.push(`${basePath ?? `/staff/${plural}`}/${encodeURIComponent(r.id)}` as Href);
  const filtered = !!q.trim() || filter.id !== filters[0]!.id;

  return (
    <>
      <SearchField value={q} onChangeText={setQ} placeholder={searchPlaceholder ?? t('stf.searchAll')} />
      {showFilters ? (
        <View style={styles.chips}>
          {filters.map((f) => (
            <Chip key={f.id} icon={filter.id === f.id ? 'check' : undefined} selected={filter.id === f.id} onPress={() => setFilter(f)}>
              {t(f.label)}
            </Chip>
          ))}
        </View>
      ) : null}
      {header}
      {rows ? (
        rows.length === 0 ? (
          filtered || !empty ? (
            <EmptyState icon={q.trim() ? 'magnifying-glass' : empty?.icon} title={t('stf.nothingHere')} />
          ) : (
            <EmptyState icon={empty.icon} title={empty.title}>
              {empty.body}
            </EmptyState>
          )
        ) : render ? (
          render(rows, (r) => (actionsFor(r).length ? setMenu(r) : open(r)))
        ) : (
          <ListGroup>
            {rows.map((r) => (
              <EntityRowView key={r.id} row={r} onOpen={() => open(r)} onMore={actionsFor(r).length ? () => setMenu(r) : undefined} />
            ))}
          </ListGroup>
        )
      ) : list.isError ? (
        <Banner
          tone="danger"
          title={t('error.title')}
          action={
            <Button variant="secondary" size="sm" onPress={() => list.refetch()}>
              {t('error.retry')}
            </Button>
          }
        >
          {t('error.body')}
        </Banner>
      ) : (
        <Skeleton lines={5} media={false} />
      )}
      {filter.server === 'archived' ? (
        <Text variant="caption" tone="inkMuted">
          {archivedNote ?? t('stf.restoreDraft')}
        </Text>
      ) : footnote ? (
        <Text variant="caption" tone="inkMuted">
          {footnote}
        </Text>
      ) : null}
      <ActionSheet title={menu?.name ?? null} actions={menu ? actionsFor(menu) : []} onClose={() => setMenu(null)} />
      <ConfirmDialog
        visible={!!confirm}
        kind={confirm?.kind ?? 'archive'}
        item={confirm?.row.name ?? ''}
        affects={confirm ? (affects?.(confirm.kind, confirm.row) ?? affectsFor(plural, confirm.kind)) : []}
        loading={busy}
        onConfirm={act}
        onCancel={() => setConfirm(null)}
      />
    </>
  );
}

/** Restore always comes back as a draft (STF-39); archive and delete list nothing extra unless the screen knows more. */
export const defaultAffects = (kind: ConfirmKind) => (kind === 'restore' ? [t('confirm.restore.draft')] : []);

/** One list row: name, subtitle, then PublishState and the "More actions" button (STF-02/05/15/19/21). */
export function EntityRowView({ row, onOpen, onMore }: { row: EntityRow; onOpen: () => void; onMore?: () => void }) {
  return (
    <View>
      <ListRow title={row.name} subtitle={[row.subtitle, row.hasDraft ? t('stf.edited') : null].filter(Boolean).join(' · ') || undefined} onPress={onOpen} />
      <View style={styles.rowActions}>
        <PublishState state={row.state} phase={row.phase} />
        {onMore ? <MoreButton name={row.name} onPress={onMore} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space['2'] },
  rowActions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space['4'], paddingBottom: space['2'] },
});
