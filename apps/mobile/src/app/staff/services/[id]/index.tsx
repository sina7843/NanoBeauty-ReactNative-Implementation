import { categoryRowSchema, entityRowSchema, staffSummarySchema, type Price, type ServiceDraft } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { z } from 'zod';
import { useAuth } from '../../../../auth/AuthProvider';
import { Banner, Button, Card, Chip, FormSection, FullRow, plainText, SegmentedControl, ServiceCard, SimpleTextEditor, Skeleton, Switch, Text, TextField } from '../../../../components';
import { priceLabel } from '../../../../booking/summary';
import { useCatalog } from '../../../../content/queries';
import { t } from '../../../../i18n';
import { money } from '../../../../i18n/format';
import { useSettings } from '../../../../settings/useSettings';
import { useStaffQuery } from '../../../../staff/api';
import { EditorActions, EditorBanners, fieldGap } from '../../../../staff/EditorChrome';
import { asideHeadStyle, EditorHeader } from '../../../../staff/EntityEditScreen';
import { setPreviewDraft } from '../../../../staff/previewDraft';
import { IntField } from '../../../../staff/IntField';
import { ListTextField, splitCommas } from '../../../../staff/ListTextField';
import { MoneyField } from '../../../../staff/MoneyField';
import { PhotoField, usePhotoSource } from '../../../../staff/PhotoField';
import { StaffScreen, useTwoColumns } from '../../../../staff/StaffScreen';
import { useServiceEditor } from '../../../../staff/useServiceEditor';

/** STF-03 price types. Promo prices come from live offers (NG-FE-9) and are never typed in; "Per unit" stays only for a service already priced that way. */
const KINDS: Exclude<Price['kind'], 'promo'>[] = ['fixed', 'from', 'range', 'consultation'];
const num = (v: number | null) => v ?? undefined;
const FACT_KEYS = ['duration', 'discomfort', 'sessions', 'downtime'] as const;
type Facts = NonNullable<ServiceDraft['facts']>;
/** One fact typed in; an empty box drops that fact, and no facts at all is `null` (TRT-05 hides the grid). */
const factsWith = (facts: ServiceDraft['facts'], k: (typeof FACT_KEYS)[number], v: string): Facts | null => {
  const next: Facts = { ...(facts ?? {}), [k]: v };
  if (!v.trim()) delete next[k];
  return FACT_KEYS.some((x) => next[x]) ? next : null;
};
/** "Jawline" → "jawline" inside a summary line; "SPF" and "HIFU" stay as typed. */
const lcFirst = (s: string) => (/^\p{Lu}\p{Ll}/u.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);
/**
 * STF-03 "Before: no retinol 3 days · After: SPF, no sauna 24 h" (R5-STF-11): the first care step whose time says
 * "before", and the first one after the visit (not "before", not "day of"). No such step: the step count.
 */
const careSummary = (care: { when: string; title: string }[]) => {
  const before = care.find((c) => /before/i.test(c.when));
  const after = care.find((c) => !/before|day of/i.test(c.when));
  const parts = [before && t('svc.careBefore', { title: lcFirst(before.title) }), after && t('svc.careAfter', { title: lcFirst(after.title) })].filter(Boolean);
  return parts.length ? parts.join(' · ') : t('svc.careSteps', { count: care.length });
};
/** STF-03 "Price and duration" is complete once the price can be shown (R4-STF-9). */
const priceValid = (p: Price) =>
  p.kind === 'consultation' ? true : p.kind === 'range' ? p.min != null && p.max != null && p.min < p.max : p.amount != null;

/**
 * `/staff/services/[id]` — STF-03 (draft, invalid, conflict, offline, savefailed) with TAB-01 on tablets. The board's
 * sections; the header shows PublishState, "Saved 2 min ago" and the customer preview (N-STF-7); Save draft | Publish is
 * the phone footer (NG-ST-21); missing fields are marked where they are (N-STF-6).
 */
export default function ServiceEdit() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { me } = useAuth();
  const editor = useServiceEditor(id);
  const twoCol = useTwoColumns();
  const categories = useStaffQuery(['categories'], '/v1/staff/categories', z.array(categoryRowSchema));
  const pros = useStaffQuery(['professionals', 'list', 'all', ''], '/v1/staff/professionals?filter=all', z.array(entityRowSchema));
  const summary = useStaffQuery(['summary'], '/v1/staff/summary', staffSummarySchema);
  const catalog = useCatalog();
  const settings = useSettings().data?.data.settings;
  const [durationOk, setDurationOk] = useState(true);
  const f = editor.form;
  const photoSource = usePhotoSource(f?.photo);
  const s = editor.service;
  const ro = editor.readOnly || s?.state === 'archived';
  const back = { to: '/staff/services' as Href, label: t('stf.services') };

  if (!f || !s) {
    return (
      <StaffScreen title={t('svc.edit')} back={back}>
        {editor.query.isError ? (
          <Banner tone="danger" title={t('error.title')} action={<Button variant="secondary" size="sm" onPress={() => editor.query.refetch()}>{t('error.retry')}</Button>}>
            {t('error.body')}
          </Banner>
        ) : (
          <Skeleton lines={6} media={false} />
        )}
      </StaffScreen>
    );
  }
  const price = f.price;
  const setPrice = (patch: Partial<Price>) => editor.setForm({ price: { ...price, ...patch } });
  const kinds = price.kind === 'perUnit' ? [...KINDS.slice(0, 3), 'perUnit' as const, 'consultation' as const] : KINDS;
  // R4-DS-4: Save / Publish wait while the description is over the editor's 600.
  const actions = { editor, name: f.name, secondApprover: !!summary.data?.secondApprover, blocked: !durationOk || (f.description?.length ?? 0) > 600 };
  // R4-DS-3: TAB-01 pairs fields side by side inside sections.
  const cols = twoCol ? 2 : 1;
  const toggle = <K extends 'concerns' | 'professionals'>(key: K, v: string) => editor.setForm({ [key]: f[key].includes(v) ? f[key].filter((x) => x !== v) : [...f[key], v] } as Pick<typeof f, K>);
  const steps = f.steps ?? [];
  const bookVia = f.bookVia ?? 'fresha';
  const setStep = (i: number, patch: Partial<{ title: string; text: string }>) => editor.setForm({ steps: steps.map((st, j) => (j === i ? { ...st, ...patch } : st)) });
  // NANO-16: the deposit is the STF-46 prepay setting (one amount for every booking), no longer STF-32's deposit rule.
  const prepay = settings?.prepay;
  // R5-STF-11: STF-03 "Skin tightening · jawline, fine lines, sagging" (category · concerns) and "Shown in the app · bookable".
  const concernNames = (catalog.data?.data.concerns ?? []).filter((c) => f.concerns.includes(c.id)).map((c) => lcFirst(c.name));
  const categorySummary = [categories.data?.find((c) => c.id === f.categoryId)?.name, concernNames.join(', ')].filter(Boolean).join(' · ');
  const shown = s.state === 'live' || s.state === 'unavailable' ? 'svc.vis.shown' : s.state === 'archived' ? 'svc.vis.hidden' : 'svc.vis.notYet';
  const visibilitySummary = `${t(shown)} · ${t(f.visibility === 'live' ? 'svc.vis.bookable' : 'svc.vis.notBookable')}`;

  // R4-STF-3: the eye previews this draft (STF-07 frame), never the live customer page.
  const openPreview = () => {
    setPreviewDraft(`services:${s.id}`, f);
    router.push(`/staff/services/${s.id}/preview` as Href);
  };
  const header = <EditorHeader state={s.state} updatedAt={s.updatedAt} preview={openPreview} />;

  return (
    <StaffScreen
      title={t('svc.edit')}
      back={back}
      // TAB-01: on two columns the state, saved time and eye open the aside's first card (N-DS-5); phones keep them in the header row.
      headerRight={twoCol ? undefined : header}
      footer={<EditorActions {...actions} part="buttons" buttons="row" />}
      aside={
        twoCol ? (
          <>
            {/* TAB-01 card 1: header, then the customer ServiceCard preview (R4-DS-2). STF-03 phones have no preview card. */}
            <Card>
              <View style={asideHeadStyle}>{header}</View>
              <ServiceCard
                layout="stacked"
                photoRatio="16 / 9"
                category={categories.data?.find((c) => c.id === f.categoryId)?.name}
                name={f.name || t('stf.newService')}
                duration={f.durationLabel ?? (f.durationMin ? t('svc.minutes', { n: f.durationMin }) : null)}
                price={f.price}
                consultation={f.price.kind === 'consultation'}
                photoSource={photoSource}
                onPress={() => undefined}
              />
              <Text variant="caption" tone="inkMuted">
                {t('svc.previewCaption')}
              </Text>
            </Card>
            <EditorActions {...actions} part="notices" />
          </>
        ) : undefined
      }
    >
      <EditorBanners editor={editor} />
      {twoCol ? null : <EditorActions {...actions} part="notices" />}

      <FormSection title={t('svc.details')} summary={f.name} columns={cols} complete={!!f.name.trim()}>
        <TextField label={t('svc.name')} value={f.name} onChangeText={(v) => editor.setForm({ name: v })} maxLength={80} disabled={ro} />
        <ListTextField
          key={`a${s.version}`}
          label={t('svc.search')}
          helper={t('svc.searchHelp')}
          items={f.aliases}
          onItems={(aliases) => editor.setForm({ aliases })}
          split={splitCommas}
          join={(i) => i.join(', ')}
          disabled={ro}
          autoCapitalize="none"
        />
      </FormSection>
      <FormSection title={t('svc.categoryConcerns')} summary={categorySummary || undefined} error={fieldGap(editor, 'categoryId', t('svc.pickCategory'))} open={!f.categoryId} columns={cols} complete={!!f.categoryId}>
        <View style={styles.cell}>
          <Text variant="label">{t('svc.category')}</Text>
          <View style={styles.chips}>
            {(categories.data ?? [])
              .filter((c) => !c.archived)
              .map((c) => (
                <Chip key={c.id} selected={f.categoryId === c.id} disabled={ro} onPress={() => editor.setForm({ categoryId: c.id })}>
                  {c.name}
                </Chip>
              ))}
          </View>
        </View>
        <View style={styles.cell}>
          <Text variant="label">{t('svc.concerns')}</Text>
          <View style={styles.chips}>
            {(catalog.data?.data.concerns ?? []).map((c) => (
              <Chip key={c.id} selected={f.concerns.includes(c.id)} disabled={ro} onPress={() => toggle('concerns', c.id)}>
                {c.name}
              </Chip>
            ))}
          </View>
        </View>
      </FormSection>
      <FormSection title={t('svc.description')} summary={f.description ? plainText(f.description) : undefined} open={false} complete={!!f.description?.trim()}>
        <SimpleTextEditor label={t('svc.description')} value={f.description ?? ''} onChangeText={(v) => editor.setForm({ description: v || null })} max={600} rows={3} disabled={ro} />
      </FormSection>
      {/* NANO-17: TRT-05 "Quick facts" grid (a box left empty is left out) and "What to expect" steps. */}
      <FormSection title={t('svc.facts')} summary={t('svc.factsSummary', { count: FACT_KEYS.filter((k) => f.facts?.[k]).length })} open={false} columns={cols} complete={FACT_KEYS.some((k) => f.facts?.[k])}>
        <FullRow>
          <Text variant="caption" tone="inkMuted">
            {t('svc.factsNote')}
          </Text>
        </FullRow>
        {FACT_KEYS.map((k) => (
          <TextField key={k} label={t(`svc.fact.${k}`)} value={f.facts?.[k] ?? ''} onChangeText={(v) => editor.setForm({ facts: factsWith(f.facts, k, v) })} maxLength={40} disabled={ro} />
        ))}
      </FormSection>
      <FormSection title={t('svc.steps')} summary={t('svc.stepsSummary', { count: steps.length })} open={false} complete={steps.length > 0}>
        {steps.map((st, i) => (
          <View key={i} style={styles.cell}>
            <TextField label={t('svc.stepTitle', { n: i + 1 })} value={st.title} onChangeText={(v) => setStep(i, { title: v })} maxLength={60} disabled={ro} />
            <TextField label={t('svc.stepText')} value={st.text} onChangeText={(v) => setStep(i, { text: v })} maxLength={300} multiline disabled={ro} />
            <Button variant="tertiary" size="sm" icon="trash" disabled={ro} onPress={() => editor.setForm({ steps: steps.filter((_, j) => j !== i) })}>
              {t('svc.removeStep', { n: i + 1 })}
            </Button>
          </View>
        ))}
        {steps.length < 8 ? (
          <Button variant="secondary" size="sm" icon="plus" disabled={ro} onPress={() => editor.setForm({ steps: [...steps, { title: '', text: '' }] })}>
            {t('svc.addStep')}
          </Button>
        ) : null}
      </FormSection>
      <FormSection title={t('svc.care')} summary={careSummary(f.care)} open={false} complete={f.care.length > 0}>
        <Text variant="caption" tone="inkMuted">
          {t('svc.careNote')}
        </Text>
      </FormSection>
      <FormSection title={t('svc.priceDuration')} summary={[priceLabel(f.price, null), f.durationMin ? `${f.durationMin} min` : null].filter(Boolean).join(' · ')} error={fieldGap(editor, 'durationMin')} columns={cols} complete={!fieldGap(editor, 'durationMin') && !!f.durationMin && priceValid(f.price)}>
        <FullRow>
          <SegmentedControl
            label={t('svc.priceType')}
            options={kinds.map((k) => t(`svc.kind.${k}`))}
            value={t(`svc.kind.${price.kind === 'promo' ? 'fixed' : price.kind}`)}
            onChange={(v) => !ro && setPrice({ kind: kinds.find((k) => t(`svc.kind.${k}`) === v)! })}
          />
        </FullRow>
        {price.kind === 'range' ? <MoneyField label={t('svc.min')} dollars={price.min} onDollars={(v) => setPrice({ min: num(v) })} disabled={ro} /> : null}
        {price.kind === 'range' ? <MoneyField label={t('svc.max')} dollars={price.max} onDollars={(v) => setPrice({ max: num(v) })} disabled={ro} /> : null}
        {price.kind !== 'range' && price.kind !== 'consultation' ? (
          <MoneyField label={t('svc.price')} dollars={price.amount} onDollars={(v) => setPrice({ amount: num(v) })} disabled={ro} />
        ) : null}
        {price.kind === 'perUnit' ? <TextField label={t('svc.unit')} value={price.unit ?? ''} onChangeText={(v) => setPrice({ unit: v })} disabled={ro} /> : null}
        <IntField
          key={`d${s.version}`}
          label={t('svc.duration')}
          value={f.durationMin}
          min={1}
          max={600}
          error={fieldGap(editor, 'durationMin')}
          disabled={ro}
          onValue={(n, ok) => (setDurationOk(ok), ok && editor.setForm({ durationMin: n }))}
        />
        <TextField label={t('svc.durationLabel')} value={f.durationLabel ?? ''} onChangeText={(v) => editor.setForm({ durationLabel: v || null })} disabled={ro} />
      </FormSection>
      <FormSection title={t('svc.professionals')} summary={(pros.data ?? []).filter((p) => f.professionals.includes(p.id)).map((p) => p.name).join(', ') || t('pro.noServices')} open={false} complete={f.professionals.length > 0}>
        <View style={styles.chips}>
          {(pros.data ?? [])
            .filter((p) => p.state !== 'archived')
            .map((p) => (
              <Chip key={p.id} selected={f.professionals.includes(p.id)} disabled={ro} onPress={() => toggle('professionals', p.id)}>
                {p.name}
              </Chip>
            ))}
        </View>
      </FormSection>
      <FormSection title={t('svc.deposit')} summary={prepay?.enabled ? t('svc.depositRule', { amount: money(prepay.amountCAD) }) : t('svc.noDeposit')} open={false}>
        <Text variant="caption" tone="inkMuted">
          {t('svc.depositNote')}
        </Text>
        {/* NANO-16: read-only here; the deposit is set in STF-46 "Pay before booking" (Owner, phase 5 screen). */}
        {me?.permissions.includes('rules.manage') ? (
          <Button variant="tertiary" size="sm" iconAfter="caret-right" onPress={() => router.push('/staff/settings/prepay' as Href)}>
            {t('svc.depositLink')}
          </Button>
        ) : null}
      </FormSection>
      <PhotoField value={f.photo} onChange={(photo) => editor.setForm({ photo })} disabled={ro} error={fieldGap(editor, 'photo', t('photo.altText'))} open={fieldGap(editor, 'photo') !== undefined} complete={!!f.photo && !fieldGap(editor, 'photo')} />
      {/* D-QA-71: "Call or text" services show Free with Call and Text on TRT-05 and never enter a visit. */}
      <FormSection title={t('svc.bookVia')} open={false} summary={t(`svc.bookVia.${bookVia}`)}>
        <SegmentedControl
          label={t('svc.bookVia')}
          options={[t('svc.bookVia.fresha'), t('svc.bookVia.contact')]}
          value={t(`svc.bookVia.${bookVia}`)}
          onChange={(v) => !ro && editor.setForm({ bookVia: v === t('svc.bookVia.contact') ? 'contact' : 'fresha' })}
        />
        <Text variant="caption" tone="inkMuted">
          {t('svc.bookViaNote')}
        </Text>
      </FormSection>
      <FormSection title={t('svc.visibility')} open={false} summary={visibilitySummary}>
        <Switch label={t('svc.bookable')} detail={t('svc.bookableSub')} value={f.visibility === 'live'} disabled={ro} onValueChange={(v) => editor.setForm({ visibility: v ? 'live' : 'unavailable' })} />
      </FormSection>
      {/* R4-STF-9: the FAQ is a section that opens its own editor (STF-40). */}
      <FormSection
        title={t('svc.faq')}
        summary={s.id === 'new' ? t('svc.faqAfterSave') : t('svc.faqSummary', { count: f.faq.length })}
        onNavigate={s.id === 'new' ? undefined : () => router.push(`/staff/services/${s.id}/faq` as Href)}
        open={false}
      />
    </StaffScreen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space['2'] },
  cell: { gap: space['2'] },
});
