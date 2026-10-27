import { mediaSchema, type Media } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { useQueryClient } from '@tanstack/react-query';
import * as DevicePhotos from 'expo-image-picker';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { z } from 'zod';
import { useAuth } from '../../auth/AuthProvider';
import { getEnv } from '../../config/env';
import { Badge, Banner, Button, Card, ConfirmDialog, EmptyState, ImagePicker, MediaTile, SearchField, Switch, Text, TextField, useToast } from '../../components';
import { useColumns } from '../../components/grid';
import { t } from '../../i18n';
import { useStaffQuery, problemText } from '../../staff/api';
import { StaffLoad, StaffScreen } from '../../staff/StaffScreen';


/**
 * `/staff/media` — STF-36 (library, empty, uploading, rights). A photo is usable only with alt text and the
 * clinic's rights confirmed (R07). The photo library is opened only when Upload is tapped (PRIV 06).
 */
export default function MediaLibrary() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const { session, me } = useAuth();
  const canPublish = !!me?.permissions.includes('content.publish');
  const [q, setQ] = useState('');
  const [archived, setArchived] = useState(false);
  const list = useStaffQuery(['media', archived, q], `/v1/staff/media?archived=${archived}${q.trim() ? `&q=${encodeURIComponent(q.trim())}` : ''}`, z.array(mediaSchema));
  const [uploading, setUploading] = useState<{ name: string; uri: string } | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const grid = useColumns(2, 10, '48%');
  const api = getEnv().apiUrl;
  /** The server's own sentence ("Photos must be 1,050 px wide or more."), NG-ST-13. */
  const [failed, setFailed] = useState<string | null>(null);
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['staff', 'media'] });

  async function upload() {
    setFailed(null);
    const picked = await DevicePhotos.launchImageLibraryAsync({ mediaTypes: ['images'], base64: true, quality: 0.85, allowsMultipleSelection: false });
    const asset = picked.canceled ? null : picked.assets[0];
    if (!asset?.base64) return;
    const name = asset.fileName ?? 'photo.jpg';
    const contentType = asset.mimeType === 'image/png' ? 'image/png' : asset.mimeType === 'image/webp' ? 'image/webp' : 'image/jpeg';
    setUploading({ name, uri: asset.uri });
    try {
      await session.authed('/v1/staff/media', { method: 'POST', body: { filename: name, contentType, data: asset.base64, width: asset.width || undefined, height: asset.height || undefined } });
      await refresh();
    } catch (e) {
      setFailed(problemText(e));
    } finally {
      setUploading(null);
    }
  }

  return (
    <StaffScreen
      title={t('media.title')}
      tabletFooter
      footer={
        <Button icon="upload-simple" fullWidth loading={!!uploading} loadingLabel={uploading ? t('media.uploading', { name: uploading.name }) : undefined} onPress={upload}>
          {t('media.upload')}
        </Button>
      }
    >
      <SearchField value={q} onChangeText={setQ} placeholder={t('media.search')} />
      <Switch label={t('media.archivedList')} value={archived} onValueChange={setArchived} />
      {/* STF-36 uploading: the chosen photo dimmed in an ImagePicker; no made-up percentage (one request). */}
      {uploading ? <ImagePicker state="uploading" source={{ uri: uploading.uri }} label={t('media.uploading', { name: uploading.name })} /> : null}
      {/* STF-36 rights: one Banner per active photo the clinic hasn't confirmed, above the grid. */}
      {(list.data ?? [])
        .filter((m) => m.status !== 'archived' && !m.rightsConfirmed)
        .map((m) => (
          <Banner key={`r-${m.id}`} tone="danger" title={t('media.rightsTitle')}>
            {t('media.rightsBody', { name: m.filename })}
          </Banner>
        ))}
      {failed ? (
        <Banner tone="danger" title={t('media.uploadFailed')}>
          {failed}
        </Banner>
      ) : null}
      {list.data ? (
        list.data.length ? (
          <>
            {/* STF-36: a two-column MediaTile grid (gap 10); the selected photo's details are edited under it. */}
            <View style={styles.grid} onLayout={grid.onLayout}>
              {list.data.map((m) => (
                <View key={m.id} style={grid.cell}>
                  <MediaTile
                    source={api && m.status === 'active' ? { uri: `${api}/v1/media/${m.id}` } : null}
                    name={m.filename}
                    rights={m.rightsConfirmed}
                    alt={!!m.altText}
                    selected={selected === m.id}
                    onPress={() => setSelected(selected === m.id ? null : m.id)}
                  />
                </View>
              ))}
            </View>
            {list.data
              .filter((m) => m.id === selected)
              .map((m) => (
                <MediaCard key={m.id} media={m} canPublish={canPublish} onChanged={refresh} onProblem={(msg) => toast({ tone: 'warning', message: msg })} />
              ))}
          </>
        ) : q.trim() || archived ? (
          <EmptyState icon="magnifying-glass" title={t('stf.nothingHere')} />
        ) : (
          // STF-36 empty (N-SEL-15): the intro lives in the empty state.
          <EmptyState icon="image" title={t('media.emptyTitle')}>
            {t('media.emptyBody')}
          </EmptyState>
        )
      ) : (
        <StaffLoad query={list} lines={3} />
      )}
    </StaffScreen>
  );
}

function MediaCard({ media: m, canPublish, onChanged, onProblem }: { media: Media; canPublish: boolean; onChanged: () => void; onProblem: (msg: string) => void }) {
  const { session } = useAuth();
  const [alt, setAlt] = useState(m.altText ?? '');
  const [rights, setRights] = useState(m.rightsConfirmed);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<'archive' | 'restore' | 'delete' | null>(null);
  const dirty = alt !== (m.altText ?? '') || rights !== m.rightsConfirmed;

  async function call(path: string, method: 'POST' | 'PUT', body: object) {
    setBusy(true);
    try {
      await session.authed(path, { method, body });
      onChanged();
    } catch (e) {
      onProblem(problemText(e));
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  }

  return (
    <Card>
      <View style={styles.head}>
        <View style={styles.flex}>
          <Text variant="body" strong numberOfLines={1}>
            {m.filename}
          </Text>
          <View style={styles.badges}>
            {/* STF-36 tile status: "Ready" when usable, "Alt text" when it still needs one (N-SEL-15). */}
            {m.status === 'archived' ? (
              <Badge tone="neutral">{t('stf.state.archived')}</Badge>
            ) : m.altText && m.rightsConfirmed ? (
              <Badge tone="success" icon="check">
                {t('media.ready')}
              </Badge>
            ) : (
              <Badge tone="warning">{m.altText ? t('media.rightsShort') : t('media.altShort')}</Badge>
            )}
            {m.inUse ? <Badge tone="info">{t('media.inUse', { count: m.inUse })}</Badge> : null}
          </View>
        </View>
      </View>
      {m.width && m.width < 1050 ? (
        <Text variant="caption" tone="inkMuted">
          {t('media.small', { width: m.width })}
        </Text>
      ) : null}
      {m.status !== 'archived' ? (
        <>
          <TextField label={t('media.alt')} helper={t('media.altHelp')} value={alt} onChangeText={setAlt} maxLength={250} />
          <Switch label={t('media.rights')} value={rights} onValueChange={setRights} />
          <Button size="sm" loading={busy} disabled={!dirty} onPress={() => call(`/v1/staff/media/${m.id}`, 'PUT', { version: m.version, altText: alt.trim() || null, rightsConfirmed: rights })}>
            {t('media.save')}
          </Button>
        </>
      ) : null}
      <View style={styles.badges}>
        {m.status === 'archived' && canPublish ? (
          <Button variant="tertiary" size="sm" onPress={() => setConfirm('restore')}>
            {t('stf.restore')}
          </Button>
        ) : m.status === 'draft' && !m.inUse ? (
          <Button variant="tertiary" size="sm" onPress={() => setConfirm('delete')}>
            {t('stf.delete')}
          </Button>
        ) : canPublish && m.status === 'active' ? (
          <Button variant="tertiary" size="sm" onPress={() => setConfirm('archive')}>
            {t('stf.archive')}
          </Button>
        ) : null}
      </View>
      <ConfirmDialog
        visible={!!confirm}
        kind={confirm ?? 'archive'}
        item={m.filename}
        loading={busy}
        onCancel={() => setConfirm(null)}
        onConfirm={() => confirm && call(`/v1/staff/media/${m.id}/${confirm}`, 'POST', { version: m.version })}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { flexDirection: 'row', gap: space['3'], alignItems: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: space['2'], alignItems: 'center' },
});
