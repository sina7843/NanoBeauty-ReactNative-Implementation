import { categoryRowSchema, staffServiceRowSchema, type CategoryRow, type StaffServiceRow } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { z } from 'zod';
import { useAuth } from '../../auth/AuthProvider';
import { Banner, Button, ConfirmDialog, Dialog, Icon, ListGroup, ListRow, Sheet, Skeleton, TextField, useToast } from '../../components';
import { PublishState } from '../../staff/Governance';
import { t } from '../../i18n';
import { ActionSheet, MoreButton, type SheetAction } from '../../staff/ActionSheet';
import { problemText, useStaffQuery } from '../../staff/api';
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
  // D-QA-33: Editors create, rename and move as drafts the Owner approves; archive stays with the Owner (D-QA-19).
  const canDraft = !!me?.permissions.includes('content.draft');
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
  async function call(path: string, body: object, method: 'POST' | 'PUT' = 'POST', draft = false) {
    setBusy(true);
    try {
      await session.authed(path, { method, body });
      await refresh();
      if (draft && !canPublish) toast({ tone: 'success', message: t('cat.submitted') });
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
    if (await call(`/v1/staff/services/${s.id}/move`, { version: s.version, categoryId }, 'POST', true)) {
      const left = (services.data ?? []).filter((x) => x.categoryName === blocked?.name && x.id !== s.id).length;
      if (!left) setBlocked(null);
    }
  }

  const actionsFor = (c: CategoryRow): SheetAction[] => {
    if (c.archived) return canPublish ? [{ label: t('stf.restore'), icon: 'arrow-counter-clockwise', onPress: () => setConfirm({ kind: 'restore', row: c }) }] : [];
    const out: SheetAction[] = [{ label: t('cat.rename'), icon: 'pencil-simple', onPress: () => setRename({ row: c, name: c.draftName ?? c.name }) }];
    if (c.treatments) out.push({ label: t('cat.moveTreatments'), icon: 'arrows-down-up', onPress: () => setBlocked(c) });
    else if (c.deletable) out.push({ label: t('stf.delete'), icon: 'trash', destructive: true, onPress: () => setConfirm({ kind: 'delete', row: c }) });
    else if (canPublish) out.push({ label: t('stf.archive'), icon: 'archive', destructive: true, onPress: () => setConfirm({ kind: 'archive', row: c }) });
    return out;
  };
  const saveRename = async () => {
    if (rename && (await call(`/v1/staff/categories/${rename.row.id}`, { version: rename.row.version, name: rename.name }, 'PUT', true))) setRename(null);
  };
  const current = moving ? (cats.data ?? []).find((c) => c.name === moving.categoryName) : undefined;

  return (
    <StaffScreen title={t('cat.title')}>
      {/* R5-STF-5: STF-04 state=rename is an inline field above the list, not a dialog. An Editor's rename is a draft (D-QA-33). */}
      {rename ? (
        <View style={styles.blocked}>
          <TextField
            label={t('cat.renameLabel', { name: rename.row.name })}
            helper={t('cat.renameHelp')}
            value={rename.name}
            onChangeText={(v) => setRename((r) => (r ? { ...r, name: v } : r))}
            maxLength={60}
            autoFocus
            returnKeyType="done"
            onSubmitEditing={saveRename}
          />
          <View style={styles.actions}>
            <Button variant="tertiary" size="sm" onPress={() => setRename(null)}>
              {t('common.cancel')}
            </Button>
            <Button variant="secondary" size="sm" loading={busy} disabled={!rename.name.trim()} onPress={saveRename}>
              {canPublish ? t('cat.save') : t('svc.submit')}
            </Button>
          </View>
        </View>
      ) : null}
      {cats.data ? (
        <ListGroup>
          {cats.data.map((c) => (
            <ListRow
              key={c.id}
              title={c.name}
              subtitle={[c.archived ? t('stf.archived') : c.treatments ? t('cat.count', { count: c.treatments }) : t('cat.empty'), c.draftName ? t('cat.renamingTo', { name: c.draftName }) : null].filter(Boolean).join(' · ')}
              chevron={false}
              trailing={
                <>
                  {c.state === 'draft' || c.state === 'review' ? <PublishState state={c.state} /> : null}
                  {rename?.row.id === c.id ? <Icon name="pencil-simple" size={20} tone="inkMuted" /> : null}
                  {canDraft && actionsFor(c).length ? <MoreButton name={c.name} onPress={() => setMenu(c)} /> : null}
                </>
              }
            />
          ))}
        </ListGroup>
      ) : cats.isError ? (
        <Banner tone="danger" title={t('error.title')} action={<Button variant="secondary" size="sm" onPress={() => cats.refetch()}>{t('error.retry')}</Button>}>
          {t('error.body')}
        </Banner>
      ) : (
        <Skeleton lines={5} media={false} />
      )}
      {canDraft ? (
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
      {/* The transparent bottom sheet over the scrim, like the "More actions" sheet (R4-STF-2). */}
      <Modal visible={!!moving} transparent animationType="slide" statusBarTranslucent onRequestClose={() => setMoving(null)}>
        <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]} accessibilityRole="button" accessibilityLabel={t('common.close')} onPress={() => setMoving(null)} />
        <View style={styles.bottom} pointerEvents="box-none">
          <ScrollView style={styles.sheet}>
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
        visible={creating !== null}
        title={t('cat.new')}
        confirmLabel={canPublish ? t('cat.save') : t('svc.submit')}
        cancelLabel={t('common.cancel')}
        loading={busy}
        onCancel={() => setCreating(null)}
        onConfirm={async () => {
          if (await call('/v1/staff/categories', { name: creating ?? '' }, 'POST', true)) setCreating(null);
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
  bottom: { flex: 1, justifyContent: 'flex-end' },
  sheet: { maxHeight: '80%', flexGrow: 0 },
  start: { alignItems: 'flex-start' },
  blocked: { gap: space['3'] },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: space['2'] },
});
