import { campaignDraftSchema, discountablePrice, entitySchema, homeLayoutViewSchema, offerPrice, type CampaignDraft, type OfferDiscount, type Service } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { Redirect, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAuth } from '../../../../auth/AuthProvider';
import { useCatalog } from '../../../../content/queries';
import { Button, Chip, DateTimeRange, Dialog, FormSection, FullRow, ListGroup, ListRow, OfferCard, SegmentedControl, SimpleTextEditor, Switch, Text, TextField, useToast } from '../../../../components';
import { money, timeZoneLabel } from '../../../../i18n/format';
import { t } from '../../../../i18n';
import { useSettings } from '../../../../settings/useSettings';
import { problemText, useStaffQuery } from '../../../../staff/api';
import { fieldGap } from '../../../../staff/EditorChrome';
import { EntityEditScreen } from '../../../../staff/EntityEditScreen';
import { useTwoColumns } from '../../../../staff/StaffScreen';
import { IntField } from '../../../../staff/IntField';
import { ListTextField, splitLines } from '../../../../staff/ListTextField';
import { MoneyField } from '../../../../staff/MoneyField';
import { PhotoField } from '../../../../staff/PhotoField';
import { draftAsOffer, homeSlot, setPreviewDraft } from '../../../../staff/previewDraft';
import { hasNewDraft, useEntityEditor } from '../../../../staff/useEntityEditor';
import { WallTimeField } from '../../../../staff/WallTimeField';

const TEMPLATES = ['halloween', 'canada_day', 'black_friday', 'holidays', 'own'] as const;
type Line = CampaignDraft['eligible'][number];
const MAX_ELIGIBLE = 10;

/** The regular fixed price a discount applies to (a treatment on offer shows its promo; `was` is the regular one). */
const regularPrice = (sv: Pick<Service, 'price'>) => discountablePrice(sv.price.kind === 'promo' ? { kind: 'fixed', amount: sv.price.was } : sv.price);
/** A picked treatment's line: catalogue name and price, offer price from the discount (the server recomputes on publish). */
export function lineFor(sv: Pick<Service, 'id' | 'name' | 'price'>, discount: OfferDiscount | null): Line | null {
  const was = regularPrice(sv);
  return was == null ? null : { title: sv.name, was, now: discount ? offerPrice(was, discount) : was, serviceId: sv.id };
}
/** "20% off" / "$25 off". */
const discountLabel = (d: OfferDiscount) => (d.type === 'percent' ? t('cmp.discountPercent', { n: d.value }) : t('cmp.discountAmount', { amount: money(d.value / 100) }));

/**
 * `/staff/campaigns/[id]` — STF-06 / TAB-02: Template (prefills from last time), Image, Text, Discount, Eligible items
 * (picked treatments, R5-DEV-2), Audience, Dates, Placement ("Audience and placement" on tablets), Terms (NG-ST-22). Lifecycle actions save unsaved edits first (NG-ST-7); a mistyped date blocks
 * saving (NG-ST-3); the header shows the lifecycle phase (NG-ST-8).
 */
/** R4-SEL-4: the code / template is chosen on the list first, so `/new` without it goes back there. */
export default function CampaignEditRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  if (id === 'new' && !hasNewDraft('campaigns')) return <Redirect href="/staff/campaigns" />;
  return <CampaignEdit />;
}

function CampaignEdit() {
  const router = useRouter();
  const toast = useToast();
  const { session, me } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();
  const editor = useEntityEditor<CampaignDraft>('campaigns', id);
  const settings = useSettings();
  const catalog = useCatalog();
  const home = useStaffQuery(['home-layout'], '/v1/staff/home-layout', homeLayoutViewSchema);
  const tz = settings.data?.data.clinic.timezone ?? 'America/Vancouver';
  const f = editor.form;
  const s = editor.service;
  const ro = editor.readOnly || s?.state === 'archived';
  const twoCol = useTwoColumns();
  const canPublish = !!me?.permissions.includes('selling.publish');
  const [copying, setCopying] = useState(false);
  const [ending, setEnding] = useState(false);
  const [replacing, setReplacing] = useState<(typeof TEMPLATES)[number] | null>(null);
  const [startOk, setStartOk] = useState(true);
  const [endOk, setEndOk] = useState(true);
  const [nowMs] = useState(() => Date.now());
  const [dtype, setDtype] = useState<OfferDiscount['type']>('percent');
  const [discountOk, setDiscountOk] = useState(true);
  const phase = s?.phase ?? null;
  const running = phase === 'live' || phase === 'scheduled' || phase === 'paused';

  async function duplicate() {
    setCopying(true);
    try {
      const copy = entitySchema.parse((await session.authed(`/v1/staff/campaigns/${id}/duplicate`, { method: 'POST', body: {} })).body);
      toast({ tone: 'success', message: t('cmp.duplicated') });
      router.push(`/staff/campaigns/${copy.id}` as Href);
    } catch (e) {
      toast({ tone: 'danger', message: problemText(e) });
    } finally {
      setCopying(false);
    }
  }

  /** Template chips fill the form from last time's campaign of that kind; edited text is replaced only after asking. */
  async function applyTemplate(k: (typeof TEMPLATES)[number]) {
    try {
      const prefill = campaignDraftSchema.partial().parse((await session.authed(`/v1/staff/campaign-templates/${k}`)).body);
      editor.setForm({ ...prefill, template: k, placement: f?.placement ?? { home: false, push: false } });
    } catch (e) {
      toast({ tone: 'danger', message: problemText(e) });
    } finally {
      setReplacing(null);
    }
  }

  const type = f?.discount?.type ?? dtype;
  const linkedCodes = s?.linkedCodes ?? [];
  const services = catalog.data?.data.services ?? [];
  const pickable = services.filter((sv) => sv.status === 'live' && regularPrice(sv) != null);
  /** A new discount re-prices the picked treatments (lines typed before 0024 keep their own prices). */
  const setDiscount = (discount: OfferDiscount | null) => {
    if (!f) return;
    if (discount) setDtype(discount.type);
    editor.setForm({
      discount,
      eligible: f.eligible.map((e) => {
        const sv = e.serviceId ? services.find((x) => x.id === e.serviceId) : undefined;
        return (sv && lineFor(sv, discount)) || e;
      }),
    });
  };
  // STF-06 / TAB-02 summary "Facials: OxyGeneo facial, SQT, Signature": the category leads when all share one.
  const cats = new Set(f?.eligible.map((e) => services.find((sv) => sv.id === e.serviceId)?.categoryId ?? null));
  const onlyCat = cats.size === 1 ? catalog.data?.data.categories.find((c) => cats.has(c.id)) : undefined;
  const names = f?.eligible.map((e) => e.title).join(', ') ?? '';
  const eligibleSummary = names && onlyCat ? `${onlyCat.name}: ${names}` : names;
  const placement = f ? (
    <>
      <Switch label={t('cmp.showOnHome')} detail={home.data ? homeSlot(home.data.offers, id ?? '') : undefined} value={f.placement.home} disabled={ro} onValueChange={(v) => editor.setForm({ placement: { ...f.placement, home: v } })} />
      <Switch label={t('cmp.sendPush')} detail={t('cmp.sendPushSub')} value={f.placement.push} disabled={ro} onValueChange={(v) => editor.setForm({ placement: { ...f.placement, push: v } })} />
      {f.placement.push && s?.state === 'live' && id !== 'new' ? (
        <Button variant="secondary" size="sm" icon="megaphone" onPress={() => router.push({ pathname: '/staff/push', params: { opens: `/offers/${id}`, title: f.title } })}>
          {t('cmp.writePush')}
        </Button>
      ) : null}
    </>
  ) : null;

  // STF-07 from the form shows the card; the header eye shows the offer page as the draft would look (R4-STF-3).
  const preview = (view?: 'page') => {
    if (!f || !id) return;
    setPreviewDraft(`campaigns:${id}`, f);
    router.push((view ? `/staff/campaigns/${id}/preview?view=${view}` : `/staff/campaigns/${id}/preview`) as Href);
  };

  return (
    <EntityEditScreen
      editor={editor}
      title={t('cmp.edit')}
      back={{ to: '/staff/campaigns', label: t('stf.campaigns') }}
      name={f?.title ?? ''}
      publishPermission="selling.publish"
      customerPreview={() => preview('page')}
      missingTitle="cmp.missingTitle"
      blocked={!startOk || !endOk || !discountOk}
      preview={
        f && id ? (
          <>
            <OfferCard offer={draftAsOffer(id, f, nowMs)} timeZone={tz} onOpen={() => preview()} onTerms={() => preview()} />
            <Button variant="tertiary" size="sm" icon="eye" onPress={() => preview()}>
              {t('cmp.preview')}
            </Button>
          </>
        ) : null
      }
      extraActions={
        id !== 'new' ? (
          <>
            {running && canPublish ? (
              <>
                <Button variant="secondary" icon={phase === 'paused' ? undefined : 'pause'} loading={editor.busy === 'action'} onPress={() => editor.action(phase === 'paused' ? 'resume' : 'pause')}>
                  {phase === 'paused' ? t('cmp.resume') : t('cmp.pause')}
                </Button>
                <Button variant="secondary" icon="stop" onPress={() => setEnding(true)}>
                  {t('cmp.end')}
                </Button>
              </>
            ) : null}
            {s?.state !== 'draft' ? (
              <Button variant="tertiary" icon="copy" loading={copying} onPress={duplicate}>
                {t('cmp.duplicate')}
              </Button>
            ) : null}
            <Dialog
              visible={ending}
              title={t('cmp.endTitle', { name: f?.title ?? '' })}
              confirmLabel={t('cmp.end')}
              cancelLabel={t('common.cancel')}
              destructive
              loading={editor.busy === 'action'}
              onCancel={() => setEnding(false)}
              onConfirm={async () => {
                await editor.action('end');
                setEnding(false);
              }}
            >
              <Text variant="body" tone="inkMuted">
                {t('cmp.endBody')}
              </Text>
            </Dialog>
          </>
        ) : null
      }
    >
      {f ? (
        <>
          <FormSection title={t('cmp.templateSection')} summary={t(`cmp.template.${f.template}`)}>
            <View style={styles.chips}>
              {TEMPLATES.map((k) => (
                <Chip key={k} selected={f.template === k} disabled={ro} onPress={() => (editor.dirty && id !== 'new' ? setReplacing(k) : applyTemplate(k))}>
                  {t(`cmp.template.${k}`)}
                </Chip>
              ))}
            </View>
            <Text variant="caption" tone="inkMuted">
              {t('cmp.templateHint')}
            </Text>
          </FormSection>
          {/* STF-06 order: Template, Image, Text, Discount, Eligible items, Audience, Dates, Placement. */}
          <PhotoField label={t('cmp.imageSection')} value={f.photo} onChange={(photo) => editor.setForm({ photo })} disabled={ro} error={fieldGap(editor, 'photo', t('photo.altText'))} open={false} />
          {/* TAB-02: Title | Eyebrow side by side; summary and body full width (R4-DS-3). */}
          <FormSection title={t('cmp.offerSection')} summary={f.title} columns={twoCol ? 2 : 1}>
            <TextField label={t('cmp.title')} value={f.title} onChangeText={(v) => editor.setForm({ title: v })} maxLength={80} disabled={ro} />
            <TextField label={t('cmp.eyebrow')} value={f.eyebrow} onChangeText={(v) => editor.setForm({ eyebrow: v })} maxLength={40} disabled={ro} />
            <FullRow>
              <TextField label={t('cmp.summary')} value={f.summary ?? ''} onChangeText={(v) => editor.setForm({ summary: v || null })} maxLength={200} disabled={ro} optional />
            </FullRow>
            {/* STF-06: SimpleTextEditor with the board's 280-character counter (NG-DS-18). */}
            <FullRow>
              <SimpleTextEditor label={t('cmp.body')} value={f.body ?? ''} onChangeText={(v) => editor.setForm({ body: v || null })} max={280} disabled={ro} />
            </FullRow>
            <TextField label={t('cmp.cta')} value={f.cta.label} onChangeText={(v) => editor.setForm({ cta: { ...f.cta, label: v } })} maxLength={60} disabled={ro} />
            <TextField label={t('cmp.ctaHref')} value={f.cta.href} onChangeText={(v) => editor.setForm({ cta: { ...f.cta, href: v } })} autoCapitalize="none" disabled={ro} />
          </FormSection>
          {/* STF-06 Discount: percent or amount off; the code is linked to the campaign in Promo codes (TAB-02 shows it). */}
          <FormSection
            title={t('promo.discountSection')}
            // STF-06 draws Discount, Eligible items and Audience folded to their summaries; TAB-02 opens Discount.
            open={twoCol}
            summary={f.discount ? [discountLabel(f.discount), linkedCodes.length ? t('cmp.linkCode', { code: linkedCodes.join(', ') }) : null].filter(Boolean).join(' · ') : t('cmp.noDiscount')}
            error={fieldGap(editor, 'discount', t('cmp.addDiscount'))}
          >
            <SegmentedControl
              label={t('promo.discountType')}
              options={[t('promo.percent'), t('promo.amount')]}
              value={type === 'percent' ? t('promo.percent') : t('promo.amount')}
              onChange={(x) => {
                if (ro) return;
                const next = x === t('promo.percent') ? 'percent' : 'amount';
                setDtype(next);
                setDiscountOk(true);
                // The number means something else in the other unit, so switching asks for it again.
                if (next !== type) setDiscount(null);
              }}
            />
            {type === 'amount' ? (
              <MoneyField key={`m${s?.version}`} label={t('cmp.discountValue')} dollars={f.discount ? f.discount.value / 100 : null} onDollars={(x) => setDiscount(x ? { type: 'amount', value: Math.round(x * 100) } : null)} disabled={ro} />
            ) : (
              <IntField
                key={`p${s?.version}`}
                label={t('cmp.discountValue')}
                helper={t('cmp.percentHelper')}
                value={f.discount?.value ?? null}
                min={1}
                max={100}
                disabled={ro}
                onValue={(n, ok) => {
                  setDiscountOk(ok);
                  if (n === null) setDiscount(null);
                  else if (ok) setDiscount({ type: 'percent', value: n });
                }}
              />
            )}
            <TextField label={t('cmp.promoCode')} value={linkedCodes.join(', ')} helper={t('cmp.promoCodeHelp')} disabled onChangeText={() => undefined} />
          </FormSection>
          {/* Eligible items are picked from the live, fixed-price treatments; was / now follow the catalogue and the discount. */}
          <FormSection title={t('cmp.eligibleSection')} open={false} summary={eligibleSummary || t('cmp.nonePicked')} error={fieldGap(editor, 'eligible')}>
            <Text variant="caption" tone="inkMuted">
              {t('cmp.pickHelp')}
            </Text>
            <View style={styles.chips}>
              {pickable.map((sv) => {
                const on = f.eligible.some((e) => e.serviceId === sv.id);
                return (
                  <Chip
                    key={sv.id}
                    selected={on}
                    icon={on ? 'check' : undefined}
                    disabled={ro || (!on && f.eligible.length >= MAX_ELIGIBLE)}
                    onPress={() => {
                      const line = lineFor(sv, f.discount);
                      editor.setForm({ eligible: on ? f.eligible.filter((e) => e.serviceId !== sv.id) : line ? [...f.eligible, line] : f.eligible });
                    }}
                  >
                    {sv.name}
                  </Chip>
                );
              })}
            </View>
            {f.eligible.length ? (
              <ListGroup>
                {f.eligible.map((e, i) => (
                  <ListRow
                    key={`${e.serviceId ?? e.title}-${i}`}
                    title={e.title}
                    subtitle={t('cmp.wasNow', { was: money(e.was), now: money(e.now) })}
                    chevron={false}
                    // A line typed before treatments were picked (or whose treatment left the menu) has no chip to untick.
                    trailing={
                      pickable.some((sv) => sv.id === e.serviceId) ? undefined : (
                        <Button variant="tertiary" size="sm" disabled={ro} onPress={() => editor.setForm({ eligible: f.eligible.filter((_, j) => j !== i) })}>
                          {t('cmp.remove')}
                        </Button>
                      )
                    }
                  />
                ))}
              </ListGroup>
            ) : null}
          </FormSection>
          {/* STF-06 "Audience" then (after Dates) "Placement"; TAB-02 has one "Audience and placement" section. */}
          <FormSection title={twoCol ? t('cmp.audiencePlacement') : t('cmp.audienceSection')} open={false} summary={t(`cmp.audience.${f.audience}`)} error={twoCol ? fieldGap(editor, 'placement', t('cmp.homeFull')) : undefined}>
            <SegmentedControl
              label={t('cmp.audience')}
              options={[t('cmp.audience.all'), t('cmp.audience.returning')]}
              value={t(`cmp.audience.${f.audience}`)}
              onChange={(v) => !ro && editor.setForm({ audience: v === t('cmp.audience.all') ? 'all' : 'returning' })}
            />
            {twoCol ? placement : null}
          </FormSection>
          <FormSection title={t('cmp.dates')}>
            <DateTimeRange tz={timeZoneLabel(tz)}>
              <WallTimeField key={`s${s?.version}`} label={t('ent.startsAt')} iso={f.startsAt} tz={tz} disabled={ro} onValidity={setStartOk} onChange={(v) => v && editor.setForm({ startsAt: v })} />
              <WallTimeField
                key={`e${s?.version}`}
                label={t('ent.endsAt')}
                iso={f.endsAt}
                tz={tz}
                disabled={ro}
                error={Date.parse(f.endsAt) <= Date.parse(f.startsAt) ? t('cmp.endsBefore') : fieldGap(editor, 'endsAt', t('cmp.endsPassed'))}
                onValidity={setEndOk}
                onChange={(v) => v && editor.setForm({ endsAt: v })}
              />
            </DateTimeRange>
          </FormSection>
          {twoCol ? null : (
            <FormSection title={t('cmp.placement')} error={fieldGap(editor, 'placement', t('cmp.homeFull'))}>
              {placement}
            </FormSection>
          )}
          <FormSection title={t('ent.termsSection')} summary={f.terms[0]} error={fieldGap(editor, 'terms', t('pkg.addTerms'))}>
            <ListTextField key={`t${s?.version}`} label={t('ent.terms')} items={f.terms} onItems={(terms) => editor.setForm({ terms })} split={splitLines} join={(i) => i.join('\n')} multiline disabled={ro} />
          </FormSection>
          <Dialog
            visible={!!replacing}
            title={t('cmp.replaceTitle')}
            confirmLabel={t('cmp.replace')}
            cancelLabel={t('common.cancel')}
            onCancel={() => setReplacing(null)}
            onConfirm={() => replacing && applyTemplate(replacing)}
          >
            <Text variant="body" tone="inkMuted">
              {t('cmp.replaceBody')}
            </Text>
          </Dialog>
        </>
      ) : null}
    </EntityEditScreen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space['2'] },
});
