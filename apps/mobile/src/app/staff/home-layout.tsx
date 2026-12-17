import { HOME_LOCKED_SECTIONS, homeLayoutViewSchema, mediaSchema, type HomeHero, type HomeLayoutView, type HomeSectionKey } from '@nano/contracts';
import { radius, space } from '@nano/design-tokens';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { z } from 'zod';
import { useAuth } from '../../auth/AuthProvider';
import { priceLabel } from '../../booking/summary';
import { Banner, Button, Dialog, EmptyState, Icon, IconButton, ListGroup, ListRow, moveItem, PhotoFrame, ReorderList, SettingRow, Sheet, Text, TextField, TextLink, useToast } from '../../components';
import { FocusPressable } from '../../components/press';
import { imageFor } from '../../content/images';
import { useCatalog, useHomeContent } from '../../content/queries';
import { t } from '../../i18n';
import { clinicDate } from '../../i18n/format';
import { settingsQueryKey, useSettings } from '../../settings/useSettings';
import { problemOf, useStaffQuery, type SaveProblem } from '../../staff/api';
import { PublishConfirmBody } from '../../staff/Governance';
import { SettingsBanners } from '../../staff/SettingsChrome';
import { EditorHeader } from '../../staff/EntityEditScreen';
import { FooterRow, StaffLoad, StaffScreen } from '../../staff/StaffScreen';
import { useTheme } from '../../theme/ThemeProvider';

const MAX_FEATURED = 8;
type Draft = Pick<HomeLayoutView, 'offers' | 'ratingLine' | 'sections' | 'featured' | 'featuredPackages' | 'concerns' | 'hero'>;

/** What the screen edits: the saved draft over what is live (an older draft without the NANO-17 fields keeps live). */
function draftOf(v: HomeLayoutView): Draft {
  const d = v.draft;
  return {
    offers: d?.offers ?? v.offers,
    ratingLine: d?.ratingLine ?? v.ratingLine,
    sections: d?.sections ?? v.sections,
    featured: d?.featured ?? v.featured,
    featuredPackages: d?.featuredPackages ?? v.featuredPackages,
    concerns: d?.concerns ?? v.concerns,
    hero: d?.hero ?? v.hero,
  };
}

/**
 * `/staff/home-layout` — STF-34 (HOME-SPEC §4): the hero, the 11 Home sections in their fixed order (Find your way, How
 * booking works and Find us always on; the Results tile locks as "Needs consent" while no pair has consent), Popular
 * treatments (up to 8, in order) and up to two offers. "Save draft" never goes live (NG-ST-16): an Owner publishes the
 * draft after the STF-09 confirm; an Editor submits it for approval.
 */
export default function HomeLayout() {
  const router = useRouter();
  const toast = useToast();
  const queryClient = useQueryClient();
  const { session, me } = useAuth();
  const canDraft = !!me?.permissions.includes('selling.draft');
  const canPublish = !!me?.permissions.includes('selling.publish');
  const view = useStaffQuery(['home-layout'], '/v1/staff/home-layout', homeLayoutViewSchema);
  const catalog = useCatalog().data?.data;
  const rating = useHomeContent().data?.data.rating ?? null;
  const consultation = useSettings().data?.data.settings.consultation.priceCAD ?? null;
  const [edit, setEdit] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [sheet, setSheet] = useState<'hero' | 'treatments' | null>(null);
  const [problem, setProblem] = useState<SaveProblem | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const v = view.data;
  const waiting = !!v?.waitingApprovalId;
  const ro = !canDraft || waiting;
  const f = edit ?? (v ? draftOf(v) : null);
  const title = (id: string) => v?.candidates.find((c) => c.id === id)?.title ?? id;
  const tz = useSettings().data?.data.clinic.timezone ?? 'America/Vancouver';
  // STF-34 row subtitle "Live until 1 Nov" (scheduled/paused offers keep their phase word).
  const until = (id: string) => {
    const c = v?.candidates.find((x) => x.id === id);
    return c ? (c.phase === 'live' ? t('home.liveUntil', { date: clinicDate(c.endsAt, tz) }) : t(`stf.phase.${c.phase}` as 'stf.phase.live')) : null;
  };
  const service = (id: string) => catalog?.services.find((s) => s.id === id);

  /** The body sent: the hero only once it was changed (an older live hero may lack the alt text the sheet requires). */
  const bodyOf = (d: Draft) => {
    const { hero, ...rest } = d;
    return JSON.stringify(hero) === JSON.stringify(v?.hero) ? rest : { ...rest, hero };
  };
  async function send(path: string, body: object, done: string) {
    if (!v) return false;
    setBusy(true);
    try {
      const next: HomeLayoutView = homeLayoutViewSchema.parse((await session.authed(path, { method: path.endsWith('home-layout') ? 'PUT' : 'POST', body })).body);
      queryClient.setQueryData(['staff', 'home-layout'], next);
      queryClient.invalidateQueries({ queryKey: settingsQueryKey });
      queryClient.invalidateQueries({ queryKey: ['content', 'home'] });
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
    if (edit && !(await send('/v1/staff/home-layout', { version: v.version, ...bodyOf(f) }, t('stf.saved')))) return;
    const version = queryClient.getQueryData<HomeLayoutView>(['staff', 'home-layout'])?.version ?? v.version;
    await send(`/v1/staff/home-layout/${next}`, { version }, next === 'publish' ? t('svc.published') : t('svc.submitted'));
  }
  const choose = () => router.push('/staff/campaigns' as Href);
  const setSection = (key: HomeSectionKey, on: boolean) =>
    f && setEdit({ ...f, sections: f.sections.map((s) => (s.key === key ? { ...s, on } : s)), ...(key === 'rating' ? { ratingLine: on } : {}) });

  // R4-SEL-6: Save draft | Publish (Submit) is the fixed bottom bar.
  const footer =
    canDraft && f && v ? (
      <FooterRow>
        <Button variant="secondary" fullWidth loading={busy && !confirming} disabled={!edit || ro} onPress={() => send('/v1/staff/home-layout', { version: v.version, ...bodyOf(f) }, t('stf.saved'))}>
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
          <Text variant="body" tone="inkMuted">
            {t('hl.intro')}
          </Text>

          <Text variant="overline" tone="inkMuted" accessibilityRole="header">
            {t('hl.hero')}
          </Text>
          <HeroCard hero={f.hero} onChange={ro ? undefined : () => setSheet('hero')} />

          <Text variant="overline" tone="inkMuted" accessibilityRole="header">
            {t('hl.sections')}
          </Text>
          <ListGroup>
            {f.sections.map((s) => {
              const lockedOn = HOME_LOCKED_SECTIONS.includes(s.key);
              const needsConsent = s.key === 'results' && !v.resultsConsent;
              const detail =
                s.key === 'rating'
                  ? rating
                    ? t('hl.sec.ratingDetail', { value: rating.value.toFixed(1), count: rating.count, source: rating.source })
                    : t('hl.sec.ratingNone')
                  : needsConsent
                    ? t('hl.sec.resultsLocked')
                    : t(`hl.sec.${s.key}Detail`);
              return (
                <SettingRow
                  key={s.key}
                  label={t(`hl.sec.${s.key}`)}
                  detail={detail}
                  checked={needsConsent ? false : s.on}
                  locked={lockedOn ? t('switch.alwaysOn') : needsConsent ? t('hl.needsConsent') : undefined}
                  disabled={ro}
                  onToggle={(on) => setSection(s.key, on)}
                />
              );
            })}
          </ListGroup>
          <Text variant="caption" tone="inkMuted">
            {t('hl.note')}
          </Text>

          <Text variant="overline" tone="inkMuted" accessibilityRole="header">
            {t('hl.popular')}
          </Text>
          {f.featured.length ? (
            <ReorderList
              items={f.featured.map((id) => {
                const s = service(id);
                return { key: id, title: s?.name ?? id, subtitle: s ? priceLabel(s.price, consultation) : null };
              })}
              disabled={ro}
              onMove={(from, to) => setEdit({ ...f, featured: moveItem(f.featured, from, to) })}
              trailing={(item) =>
                ro ? null : <IconButton icon="trash" label={t('home.removeOne', { title: item.title })} onPress={() => setEdit({ ...f, featured: f.featured.filter((x) => x !== item.key) })} />
              }
            />
          ) : (
            <Text variant="caption" tone="inkMuted">
              {t('hl.popularEmpty')}
            </Text>
          )}
          {ro ? null : (
            <View style={styles.start}>
              <Button variant="tertiary" icon="pencil-simple" onPress={() => setSheet('treatments')}>
                {t('hl.changeTreatments')}
              </Button>
            </View>
          )}

          <Text variant="overline" tone="inkMuted" accessibilityRole="header">
            {t('hl.offers')}
          </Text>
          <Text variant="caption" tone="inkMuted">
            {t('home.intro')}
          </Text>
          {f.offers.length ? (
            // STF-34 ReorderList (NG-DS-18): drag the handle or use Move up / Move down; the bin removes an offer.
            <ReorderList
              items={f.offers.map((id) => ({ key: id, title: title(id), subtitle: until(id) }))}
              disabled={ro}
              onMove={(from, to) => setEdit({ ...f, offers: moveItem(f.offers, from, to) })}
              trailing={(item) =>
                ro ? null : <IconButton icon="trash" label={t('home.removeOne', { title: item.title })} onPress={() => setEdit({ ...f, offers: f.offers.filter((x) => x !== item.key) })} />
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
          <Modal visible={sheet !== null} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setSheet(null)}>
            {sheet === 'hero' ? (
              <HeroSheet hero={f.hero} onClose={() => setSheet(null)} onDone={(hero) => (setEdit({ ...f, hero }), setSheet(null))} />
            ) : sheet === 'treatments' ? (
              <TreatmentsSheet
                chosen={f.featured}
                services={(catalog?.services ?? []).filter((s) => s.status === 'live').map((s) => ({ id: s.id, name: s.name, price: priceLabel(s.price, consultation) }))}
                onClose={() => setSheet(null)}
                onDone={(featured) => (setEdit({ ...f, featured }), setSheet(null))}
              />
            ) : null}
          </Modal>
        </>
      ) : (
        <StaffLoad query={view} />
      )}
    </StaffScreen>
  );
}

/** STF-34 hero card: thumbnail, title, subtitle and "Change photo or words". */
function HeroCard({ hero, onChange }: { hero: Draft['hero']; onChange?: () => void }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.hero, { backgroundColor: colors.surface, borderColor: colors.line }]}>
      <View style={styles.heroThumb}>
        <PhotoFrame source={imageFor(hero.photo)} alt={hero.alt} ratio="4 / 3" rounded={false} />
      </View>
      <View style={styles.heroText}>
        <Text variant="body" strong>
          {hero.title}
        </Text>
        <Text variant="caption" tone="inkMuted">
          {hero.subtitle}
        </Text>
        {onChange ? <TextLink onPress={onChange}>{t('hl.heroChange')}</TextLink> : null}
      </View>
    </View>
  );
}

/**
 * The hero sheet (HOME-SPEC §4): a photo from the active library only, Title ≤ 40, Subtitle ≤ 60, Alt text required.
 * "Use these" puts them in the screen's draft; nothing is saved until Save draft.
 */
function HeroSheet({ hero, onClose, onDone }: { hero: Draft['hero']; onClose: () => void; onDone: (hero: HomeHero) => void }) {
  const { colors } = useTheme();
  const media = useStaffQuery(['media', false, ''], '/v1/staff/media?archived=false', z.array(mediaSchema));
  const active = (media.data ?? []).filter((m) => m.status === 'active');
  const [photo, setPhoto] = useState(hero.photo);
  const [title, setTitle] = useState(hero.title);
  const [subtitle, setSubtitle] = useState(hero.subtitle);
  const [alt, setAlt] = useState(hero.alt);
  const [tried, setTried] = useState(false);
  const check = (v: string, max: number) => (!v.trim() ? t('hl.required') : v.trim().length > max ? t('hl.tooLong', { count: max }) : undefined);
  const errors = { title: check(title, 40), subtitle: check(subtitle, 60), alt: check(alt, 200) };
  const ok = !errors.title && !errors.subtitle && !errors.alt;
  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={{ backgroundColor: colors.surfaceRaised }} contentContainerStyle={styles.grow} keyboardShouldPersistTaps="handled">
        <Sheet
          title={t('hl.heroSheet')}
          onClose={onClose}
          actions={
            <Button
              fullWidth
              onPress={() => {
                setTried(true);
                if (ok) onDone({ photo, title: title.trim(), subtitle: subtitle.trim(), alt: alt.trim() });
              }}
            >
              {t('hl.useHero')}
            </Button>
          }
        >
          <Text variant="label">{t('hl.photo')}</Text>
          {active.length ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.photos}>
              {active.map((m) => {
                const ref = `media:${m.id}`;
                const picked = photo === ref;
                return (
                  <FocusPressable
                    key={m.id}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: picked }}
                    accessibilityLabel={t('hl.photoLabel', { name: m.altText ?? m.filename })}
                    onPress={() => {
                      setPhoto(ref);
                      if (!alt.trim() && m.altText) setAlt(m.altText);
                    }}
                    style={[styles.photo, { borderColor: picked ? colors.primary : colors.line }]}
                  >
                    <PhotoFrame source={imageFor(ref)} alt={m.altText ?? m.filename} ratio="4 / 3" rounded={false} />
                    {picked ? (
                      <View style={[styles.check, { backgroundColor: colors.primary }]}>
                        <Icon name="check" size={16} color={colors.onPrimary} />
                      </View>
                    ) : null}
                  </FocusPressable>
                );
              })}
            </ScrollView>
          ) : (
            <Text variant="caption" tone="inkMuted">
              {media.isPending ? t('common.loading') : t('hl.noPhotos')}
            </Text>
          )}
          <TextField label={t('hl.title')} value={title} onChangeText={setTitle} maxLength={40} error={tried ? errors.title : undefined} />
          <TextField label={t('hl.subtitle')} value={subtitle} onChangeText={setSubtitle} maxLength={60} error={tried ? errors.subtitle : undefined} />
          <TextField label={t('hl.alt')} helper={t('hl.altHint')} value={alt} onChangeText={setAlt} maxLength={200} error={tried ? errors.alt : undefined} />
        </Sheet>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** "Change treatments": the live treatments; tap to add or remove, up to 8, kept in the order chosen. */
function TreatmentsSheet({ chosen, services, onClose, onDone }: { chosen: string[]; services: { id: string; name: string; price: string }[]; onClose: () => void; onDone: (ids: string[]) => void }) {
  const { colors } = useTheme();
  const [picked, setPicked] = useState(chosen.filter((id) => services.some((s) => s.id === id)));
  const full = picked.length >= MAX_FEATURED;
  return (
    <ScrollView style={{ backgroundColor: colors.surfaceRaised }} contentContainerStyle={styles.grow}>
      <Sheet
        title={t('hl.pickTitle')}
        onClose={onClose}
        actions={
          <Button fullWidth onPress={() => onDone(picked)}>
            {t('hl.done')}
          </Button>
        }
      >
        <Text variant="caption" tone="inkMuted">
          {t('hl.pickNote', { count: MAX_FEATURED })}
        </Text>
        <ListGroup>
          {services.map((s) => {
            const on = picked.includes(s.id);
            return (
              <ListRow
                key={s.id}
                icon={on ? 'check-circle' : 'plus'}
                title={s.name}
                subtitle={s.price}
                checked={on}
                onPress={on ? () => setPicked(picked.filter((x) => x !== s.id)) : full ? undefined : () => setPicked([...picked, s.id])}
              />
            );
          })}
        </ListGroup>
        {full ? (
          <Text variant="caption" tone="inkMuted" accessibilityLiveRegion="polite">
            {t('hl.pickFull', { n: MAX_FEATURED })}
          </Text>
        ) : null}
      </Sheet>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  grow: { flexGrow: 1 },
  start: { alignItems: 'flex-start' },
  hero: { flexDirection: 'row', alignItems: 'center', gap: space['3'], padding: space['3'], borderRadius: radius.md, borderWidth: 1 },
  heroThumb: { width: 112, borderRadius: radius.sm, overflow: 'hidden' },
  heroText: { flex: 1, gap: space['0-5'] },
  photos: { gap: space['2'] },
  photo: { width: 132, borderRadius: radius.sm, borderWidth: 2, overflow: 'hidden' },
  check: { position: 'absolute', top: 6, right: 6, width: 24, height: 24, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
});
