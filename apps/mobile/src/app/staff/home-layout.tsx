import { homeLayoutViewSchema, type HomeLayoutView } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { Banner, Button, Dialog, EmptyState, IconButton, ListGroup, ListRow, Skeleton, Switch, Text, useToast } from '../../components';
import { t } from '../../i18n';
import { settingsQueryKey } from '../../settings/useSettings';
import { problemOf, useStaffQuery, type SaveProblem } from '../../staff/api';
import { PublishState } from '../../staff/Governance';
import { SettingsBanners } from '../../staff/SettingsChrome';
import { StaffScreen } from '../../staff/StaffScreen';

/**
 * `/staff/home-layout` — STF-34: up to two offers on Home, in order, and the rating line. "Save draft" never goes
 * live (NG-ST-16): an Owner publishes the draft after the STF-09 confirm; an Editor submits it for approval.
 */
export default function HomeLayout() {
  const router = useRouter();
  const toast = useToast();
  const queryClient = useQueryClient();
  const { session, me } = useAuth();
  const canDraft = !!me?.permissions.includes('selling.draft');
  const canPublish = !!me?.permissions.includes('selling.publish');
  const view = useStaffQuery(['home-layout'], '/v1/staff/home-layout', homeLayoutViewSchema);
  const [edit, setEdit] = useState<{ offers: string[]; ratingLine: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [problem, setProblem] = useState<SaveProblem | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const v = view.data;
  const waiting = !!v?.waitingApprovalId;
  const ro = !canDraft || waiting;
  const f = edit ?? (v ? (v.draft ?? { offers: v.offers, ratingLine: v.ratingLine }) : null);
  const title = (id: string) => v?.candidates.find((c) => c.id === id)?.title ?? id;

  async function send(path: string, body: object, done: string) {
    if (!v) return false;
    setBusy(true);
    try {
      const next: HomeLayoutView = homeLayoutViewSchema.parse((await session.authed(path, { method: path.endsWith('home-layout') ? 'PUT' : 'POST', body })).body);
      queryClient.setQueryData(['staff', 'home-layout'], next);
      queryClient.invalidateQueries({ queryKey: settingsQueryKey });
      setEdit(null);
      setProblem(null);
      toast({ tone: 'success', message: done });
      return true;
    } catch (e) {
      const p = problemOf(e);
      setProblem(p.kind);
      setMessage(p.message);
      return false;
    } finally {
      setBusy(false);
    }
  }
  // Publish/Submit act on the saved draft, so unsaved edits are saved first.
  async function saveThen(next: 'publish' | 'submit') {
    if (!v || !f) return;
    if (edit && !(await send('/v1/staff/home-layout', { version: v.version, ...f }, t('stf.saved')))) return;
    const version = queryClient.getQueryData<HomeLayoutView>(['staff', 'home-layout'])?.version ?? v.version;
    await send(`/v1/staff/home-layout/${next}`, { version }, next === 'publish' ? t('svc.published') : t('svc.submitted'));
  }
  const choose = () => router.push('/staff/campaigns' as Href);

  return (
    <StaffScreen title={t('stf.homeLayout')}>
      <SettingsBanners problem={problem} message={message} notice={null} reload={() => (setEdit(null), setProblem(null), view.refetch())} />
      {f && v ? (
        <>
          <View style={styles.status}>
            <PublishState state={waiting ? 'review' : 'live'} />
            <IconButton icon="eye" label={t('svc.preview')} variant="outline" onPress={() => router.push('/home' as Href)} />
          </View>
          {v.draft && !waiting ? (
            <Text variant="caption" tone="inkMuted">
              {t('home.draftChanges')}
            </Text>
          ) : null}
          {waiting ? <Banner tone="info" title={t('home.waiting')} /> : null}
          <Text variant="body">{t('home.intro')}</Text>
          {f.offers.length ? (
            <ListGroup>
              {f.offers.map((id, i) => (
                <View key={id}>
                  <ListRow title={`${i + 1}. ${title(id)}`} chevron={false} />
                  {!ro ? (
                    <View style={styles.rowActions}>
                      {i > 0 ? (
                        <Button variant="tertiary" size="sm" onPress={() => setEdit({ ...f, offers: [f.offers[1]!, f.offers[0]!] })}>
                          {t('home.up')}
                        </Button>
                      ) : null}
                      <Button variant="tertiary" size="sm" onPress={() => setEdit({ ...f, offers: f.offers.filter((x) => x !== id) })}>
                        {t('home.remove')}
                      </Button>
                    </View>
                  ) : null}
                </View>
              ))}
            </ListGroup>
          ) : (
            <EmptyState
              icon="megaphone"
              title={t('home.emptyTitle')}
              actions={
                <Button variant="secondary" icon="plus" onPress={choose}>
                  {t('home.choose')}
                </Button>
              }
            >
              {t('home.emptyBody')}
            </EmptyState>
          )}
          {f.offers.length ? (
            <Button variant="tertiary" icon="arrows-down-up" onPress={choose}>
              {t('home.replace')}
            </Button>
          ) : null}
          {!ro && f.offers.length < 2 && v.candidates.some((c) => !f.offers.includes(c.id)) ? (
            <ListGroup header={t('home.offers')} footer={t('home.max')}>
              {v.candidates
                .filter((c) => !f.offers.includes(c.id))
                .map((c) => (
                  <ListRow key={c.id} title={c.title} subtitle={t(`stf.phase.${c.phase}` as 'stf.phase.live')} value={t('home.add')} onPress={() => setEdit({ ...f, offers: [...f.offers, c.id] })} />
                ))}
            </ListGroup>
          ) : null}
          <Text variant="overline" tone="inkMuted">
            {t('home.alsoOn')}
          </Text>
          <Switch label={t('home.ratingLabel')} detail={t('home.ratingDetail')} value={f.ratingLine} disabled={ro} onValueChange={(on) => setEdit({ ...f, ratingLine: on })} />
          {canDraft ? (
            <View style={styles.actions}>
              <Button variant="secondary" fullWidth loading={busy && !confirming} disabled={!edit || ro} onPress={() => send('/v1/staff/home-layout', { version: v.version, ...f }, t('stf.saved'))}>
                {t('svc.saveDraft')}
              </Button>
              {canPublish ? (
                <Button fullWidth disabled={ro || (!edit && !v.draft)} onPress={() => setConfirming(true)}>
                  {t('svc.publish')}
                </Button>
              ) : (
                <Button fullWidth loading={busy} disabled={ro || (!edit && !v.draft)} onPress={() => saveThen('submit')}>
                  {t('svc.submit')}
                </Button>
              )}
            </View>
          ) : (
            <Text variant="caption" tone="inkMuted">
              {t('home.readOnly')}
            </Text>
          )}
          <Dialog
            visible={confirming}
            title={t('svc.publishTitle', { name: t('stf.homeLayout') })}
            confirmLabel={t('svc.publish')}
            cancelLabel={t('common.cancel')}
            loading={busy}
            onCancel={() => setConfirming(false)}
            onConfirm={async () => {
              await saveThen('publish');
              setConfirming(false);
            }}
          >
            <Text variant="body" tone="inkMuted">
              {t('svc.publishBody')}
            </Text>
          </Dialog>
        </>
      ) : (
        <Skeleton lines={5} media={false} />
      )}
    </StaffScreen>
  );
}

const styles = StyleSheet.create({
  status: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowActions: { flexDirection: 'row', gap: space['2'], justifyContent: 'flex-end', paddingHorizontal: space['4'], paddingBottom: space['2'] },
  actions: { gap: space['3'] },
});
