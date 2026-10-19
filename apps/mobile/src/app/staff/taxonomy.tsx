import { categoryRowSchema, staffServiceRowSchema, type CategoryRow, type StaffServiceRow } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';
import { z } from 'zod';
import { useAuth } from '../../auth/AuthProvider';
import { Banner, Button, ConfirmDialog, Dialog, ListGroup, ListRow, PermissionNotice, Sheet, Skeleton, TextField, useToast } from '../../components';
import { t } from '../../i18n';
import { ActionSheet, MoreButton, type SheetAction } from '../../staff/ActionSheet';
import { permissionPhrase, problemText, useStaffQuery } from '../../staff/api';
import { defaultAffects, type ConfirmKind } from '../../staff/EntityList';
import { StaffScreen } from '../../staff/StaffScreen';
import { useTheme } from '../../theme/ThemeProvider';

/**
 * `/staff/taxonomy` — STF-04 (list, rename, move, blocked): each category has a "More actions" sheet (Rename,
 * Archive / Delete / Restore, D36); a category with treatments shows the blocked state, and each treatment moves
 * through the "Move {name} to…" sheet (N-STF-8). Roles that can't change categories read the list only (NG-ST-other f).
 */
export default function Taxonomy() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const { colors } = useTheme();
  const { session, me } = useAuth();
  const canPublish = !!me?.permissions.includes('content.publish');
  const cats = useStaffQuery(['categories'], '/v1/staff/categories', z.array(categoryRowSchema));
  const services = useStaffQuery(['services', 'all', ''], '/v1/staff/services?filter=all', z.array(staffServiceRowSchema));
  const [rename, setRename] = useState<{ row: CategoryRow; name: string } | null>(null);
  const [creating, setCreating] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<{ kind: ConfirmKind; row: CategoryRow } | null>(null);
  const [blocked, setBlocked] = useState<CategoryRow | null>(null);
  const [menu, setMenu] = useState<CategoryRow | null>(null);
  const [moving, setMoving] = useState<StaffServiceRow | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = () => Promise.all([queryClient.invalidateQueries({ queryKey: ['staff', 'categories'] }), queryClient.invalidateQueries({ queryKey: ['staff', 'services'] })]);
  async function call(path: string, body: object, method: 'POST' | 'PUT' = 'POST') {
    setBusy(true);
    try {
      await session.authed(path, { method, body });
      await refresh();
      return true;
    } catch (e) {
      toast({ tone: 'danger', message: problemText(e) });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function move(s: StaffServiceRow, categoryId: string) {
    setMoving(null);
    if (await call(`/v1/staff/services/${s.id}/move`, { version: s.version, categoryId })) {
      const left = (services.data ?? []).filter((x) => x.categoryName === blocked?.name && x.id !== s.id).length;
      if (!left) setBlocked(null);
    }
  }

  const actionsFor = (c: CategoryRow): SheetAction[] =>
    c.archived
      ? [{ label: t('stf.restore'), icon: 'arrow-counter-clockwise', onPress: () => setConfirm({ kind: 'restore', row: c }) }]
      : [
          { label: t('cat.rename'), icon: 'pencil-simple', onPress: () => setRename({ row: c, name: c.name }) },
          c.treatments
            ? { label: t('cat.moveTreatments'), icon: 'arrows-down-up', onPress: () => setBlocked(c) }
            : c.deletable
              ? { label: t('stf.delete'), icon: 'trash', destructive: true, onPress: () => setConfirm({ kind: 'delete', row: c }) }
              : { label: t('stf.archive'), icon: 'archive', destructive: true, onPress: () => setConfirm({ kind: 'archive', row: c }) },
        ];
  const current = moving ? (cats.data ?? []).find((c) => c.name === moving.categoryName) : undefined;

  return (
    <StaffScreen title={t('cat.title')}>
      {!canPublish ? <PermissionNotice action={permissionPhrase('content.publish')} role={me?.roles.join(' + ') || '—'} /> : null}
      {cats.data ? (
        <ListGroup>
          {cats.data.map((c) => (
            <View key={c.id} style={styles.row}>
              <View style={styles.flex}>
                <ListRow title={c.name} subtitle={c.archived ? t('stf.archived') : c.treatments ? t('cat.count', { count: c.treatments }) : t('cat.empty')} chevron={false} />
              </View>
              {canPublish ? <MoreButton name={c.name} onPress={() => setMenu(c)} /> : null}
            </View>
          ))}
        </ListGroup>
      ) : cats.isError ? (
        <Banner tone="danger" title={t('error.title')} action={<Button variant="secondary" size="sm" onPress={() => cats.refetch()}>{t('error.retry')}</Button>}>
          {t('error.body')}
        </Banner>
      ) : (
        <Skeleton lines={5} media={false} />
      )}
      {canPublish ? (
        <View style={styles.start}>
          <Button variant="tertiary" icon="plus" onPress={() => setCreating('')}>
            {t('cat.new')}
          </Button>
        </View>
      ) : null}

      {blocked ? (
        <View style={styles.blocked}>
          <Banner tone="warning" title={t('cat.blockedTitle', { name: blocked.name })}>
            {t('cat.blockedBody', { count: blocked.treatments })}
          </Banner>
          <ListGroup>
            {(services.data ?? [])
              .filter((s) => s.categoryName === blocked.name)
              .map((s) => (
                <ListRow key={s.id} title={s.name} value={t('cat.moveShort')} onPress={() => setMoving(s)} />
              ))}
          </ListGroup>
        </View>
      ) : null}

      <ActionSheet title={menu?.name ?? null} actions={menu ? actionsFor(menu) : []} onClose={() => setMenu(null)} />
      <Modal visible={!!moving} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setMoving(null)}>
        <View style={[styles.flex, { backgroundColor: colors.surfaceRaised }]}>
          <ScrollView contentContainerStyle={styles.grow}>
            <Sheet title={t('cat.move', { name: moving?.name ?? '' })} onClose={() => setMoving(null)}>
              <ListGroup>
                {(cats.data ?? [])
                  .filter((c) => !c.archived)
                  .map((c) =>
                    c.id === current?.id ? (
                      <ListRow key={c.id} title={c.name} subtitle={t('cat.now')} value={t('cat.current')} chevron={false} />
                    ) : (
                      <ListRow key={c.id} title={c.name} disabled={busy} onPress={() => moving && move(moving, c.id)} />
                    ),
                  )}
              </ListGroup>
            </Sheet>
          </ScrollView>
        </View>
      </Modal>
      <Dialog
        visible={!!rename}
        title={t('cat.rename')}
        confirmLabel={t('cat.save')}
        cancelLabel={t('common.cancel')}
        loading={busy}
        onCancel={() => setRename(null)}
        onConfirm={async () => {
          if (rename && (await call(`/v1/staff/categories/${rename.row.id}`, { version: rename.row.version, name: rename.name }, 'PUT'))) setRename(null);
        }}
      >
        <TextField label={t('cat.renameLabel', { name: rename?.row.name ?? '' })} helper={t('cat.renameHelp')} value={rename?.name ?? ''} onChangeText={(v) => setRename((r) => (r ? { ...r, name: v } : r))} maxLength={60} />
      </Dialog>
      <Dialog
        visible={creating !== null}
        title={t('cat.new')}
        confirmLabel={t('cat.save')}
        cancelLabel={t('common.cancel')}
        loading={busy}
        onCancel={() => setCreating(null)}
        onConfirm={async () => {
          if (await call('/v1/staff/categories', { name: creating ?? '' })) setCreating(null);
        }}
      >
        <TextField label={t('cat.name')} value={creating ?? ''} onChangeText={setCreating} maxLength={60} />
      </Dialog>
      <ConfirmDialog
        visible={!!confirm}
        kind={confirm?.kind ?? 'archive'}
        item={confirm?.row.name ?? ''}
        affects={confirm ? defaultAffects(confirm.kind) : []}
        loading={busy}
        onCancel={() => setConfirm(null)}
        onConfirm={async () => {
          if (confirm && (await call(`/v1/staff/categories/${confirm.row.id}/${confirm.kind}`, { version: confirm.row.version }))) setConfirm(null);
        }}
      />
    </StaffScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  grow: { flexGrow: 1 },
  row: { flexDirection: 'row', alignItems: 'center', paddingRight: space['2'] },
  start: { alignItems: 'flex-start' },
  blocked: { gap: space['3'] },
});
