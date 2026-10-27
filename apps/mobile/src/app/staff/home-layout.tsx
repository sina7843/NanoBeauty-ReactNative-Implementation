import { homeLayoutViewSchema, type HomeLayoutView } from '@nano/contracts';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { Banner, Button, Dialog, EmptyState, IconButton, ListGroup, ListRow, moveItem, ReorderList, Switch, Text, useToast } from '../../components';
import { t } from '../../i18n';
import { clinicDate } from '../../i18n/format';
import { settingsQueryKey, useSettings } from '../../settings/useSettings';
import { problemOf, useStaffQuery, type SaveProblem } from '../../staff/api';
import { PublishConfirmBody } from '../../staff/Governance';
import { SettingsBanners } from '../../staff/SettingsChrome';
import { EditorHeader } from '../../staff/EntityEditScreen';
import { FooterRow, StaffLoad, StaffScreen } from '../../staff/StaffScreen';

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
  const tz = useSettings().data?.data.clinic.timezone ?? 'America/Vancouver';
  // STF-34 row subtitle "Live until 1 Nov" (scheduled/paused offers keep their phase word).
  const until = (id: string) => {
    const c = v?.candidates.find((x) => x.id === id);
    return c ? (c.phase === 'live' ? t('home.liveUntil', { date: clinicDate(c.endsAt, tz) }) : t(`stf.phase.${c.phase}` as 'stf.phase.live')) : null;
  };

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

  // R4-SEL-6: Save draft | Publish (Submit) is the fixed bottom bar.
  const footer =
    canDraft && f && v ? (
      <FooterRow>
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
      </FooterRow>
    ) : undefined;

  return (
    <StaffScreen
      title={t('stf.homeLayout')}
      footer={footer}
      // N-SEL-2: the layout's state ("Draft" while a draft is saved, else Live) and the customer Home preview.
      headerRight={v ? <EditorHeader state={waiting ? 'review' : v.draft ? 'draft' : 'live'} preview="/home" /> : undefined}
    >
      <SettingsBanners problem={problem} message={message} notice={null} reload={() => (setEdit(null), setProblem(null), view.refetch())} />
      {f && v ? (
        <>
          {/* R4-SEL-1: state and eye live only in the header row. */}
          {v.draft && !waiting ? (
            <Text variant="caption" tone="inkMuted">
              {t('home.draftChanges')}
            </Text>
          ) : null}
          {waiting ? <Banner tone="info" title={t('home.waiting')} /> : null}
          <Text variant="body">{t('home.intro')}</Text>
          {f.offers.length ? (
            // STF-34 ReorderList (NG-DS-18): drag the handle or use Move up / Move down; the bin removes an offer.
            <ReorderList
              items={f.offers.map((id) => ({ key: id, title: title(id), subtitle: until(id) }))}
              disabled={ro}
              onMove={(from, to) => setEdit({ ...f, offers: moveItem(f.offers, from, to) })}
              trailing={(item) =>
                ro ? null : (
                  <IconButton icon="trash" label={t('home.removeOne', { title: item.title })} onPress={() => setEdit({ ...f, offers: f.offers.filter((x) => x !== item.key) })} />
                )
              }
            />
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
          {canDraft ? null : (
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
            <PublishConfirmBody lines={[]} />
          </Dialog>
        </>
      ) : (
        <StaffLoad query={view} />
      )}
    </StaffScreen>
  );
}
