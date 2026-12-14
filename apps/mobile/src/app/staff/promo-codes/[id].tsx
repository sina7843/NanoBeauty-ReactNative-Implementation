import { categoryRowSchema, entityRowSchema, type PromoDraft } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { z } from 'zod';
import { Chip, DateTimeRange, FormSection, SegmentedControl, Text, TextField } from '../../../components';
import { timeZoneLabel } from '../../../i18n/format';
import { t } from '../../../i18n';
import { useSettings } from '../../../settings/useSettings';
import { useStaffQuery } from '../../../staff/api';
import { fieldGap } from '../../../staff/EditorChrome';
import { EntityEditScreen, PreviewCard } from '../../../staff/EntityEditScreen';
import { IntField } from '../../../staff/IntField';
import { MoneyField } from '../../../staff/MoneyField';
import { hasNewDraft, useEntityEditor } from '../../../staff/useEntityEditor';
import { WallTimeField } from '../../../staff/WallTimeField';

type Kind = 'category' | 'package' | 'gift' | 'all';
const KINDS: Kind[] = ['category', 'package', 'gift', 'all'];
/** Which picker tab an `appliesTo` belongs to ("category:facials" → Treatments). */
export const kindOf = (appliesTo: string): Kind => (appliesTo.startsWith('package:') ? 'package' : appliesTo.startsWith('gift:') ? 'gift' : appliesTo.startsWith('category:') || appliesTo.startsWith('service:') ? 'category' : 'all');

/**
 * `/staff/promo-codes/[id]` — STF-20: Code, Discount, Eligible items (picked from the catalogue, NG-ST-19), Limits,
 * Dates. Field-level errors (N-SEL-8); a mistyped date blocks saving (NG-ST-3). Discount changes are offer terms (D35).
 */
/** R4-SEL-4: the code / template is chosen on the list first, so `/new` without it goes back there. */
export default function PromoEditRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  if (id === 'new' && !hasNewDraft('promo-codes')) return <Redirect href="/staff/promo-codes" />;
  return <PromoEdit />;
}

function PromoEdit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const editor = useEntityEditor<PromoDraft>('promo-codes', id);
  const campaigns = useStaffQuery(['campaigns', 'list', 'all', ''], '/v1/staff/campaigns?filter=all', z.array(entityRowSchema));
  const categories = useStaffQuery(['categories'], '/v1/staff/categories', z.array(categoryRowSchema));
  const packages = useStaffQuery(['packages', 'list', 'live', ''], '/v1/staff/packages?filter=live', z.array(entityRowSchema));
  const settings = useSettings();
  const tz = settings.data?.data.clinic.timezone ?? 'America/Vancouver';
  const f = editor.form;
  const v = editor.service?.version;
  const ro = editor.readOnly || editor.service?.state === 'archived';
  const [kind, setKind] = useState<Kind | null>(null);
  const [startOk, setStartOk] = useState(true);
  const [endOk, setEndOk] = useState(true);
  const [limitsOk, setLimitsOk] = useState<Record<string, boolean>>({});
  if (!f) return <EntityEditScreen editor={editor} title={t('promo.edit')} back={{ to: '/staff/promo-codes', label: t('stf.promoCodes') }} name="" publishPermission="selling.publish">{null}</EntityEditScreen>;
  const tab = kind ?? kindOf(f.appliesTo);
  const percentError = f.discount.type === 'percent' && f.discount.value > 100 ? t('promo.percentMax') : undefined;
  const pick = (appliesTo: string, appliesLabel: string) => editor.setForm({ appliesTo, appliesLabel });
  const options: { to: string; label: string }[] =
    tab === 'category'
      ? [{ to: 'category:any', label: t('promo.allTreatments') }, ...(categories.data ?? []).filter((c) => !c.archived).map((c) => ({ to: `category:${c.id}`, label: c.name }))]
      : tab === 'package'
        ? [{ to: 'package:any', label: t('promo.allPackages') }, ...(packages.data ?? []).map((p) => ({ to: `package:${p.id}`, label: p.name }))]
        : tab === 'gift'
          ? [{ to: 'gift:any', label: t('promo.giftCards') }]
          : [{ to: 'all:any', label: t('promo.anything') }];
  const known = options.some((o) => o.to === f.appliesTo);
  return (
    <EntityEditScreen
      editor={editor}
      draftDetail={t('stf.notLive')}
      title={t('promo.edit')}
      back={{ to: '/staff/promo-codes', label: t('stf.promoCodes') }}
      name={f.code}
      publishPermission="selling.publish"
      customerPreview="/promo"
      blocked={!startOk || !endOk || !!percentError || Object.values(limitsOk).some((ok) => !ok)}
      preview={<PreviewCard title={f.code} lines={[f.description, f.appliesLabel]} />}
    >
      <FormSection title={t('promo.codeSection')} summary={f.code}>
        <TextField
          label={t('promo.code')}
          helper={id === 'new' ? t('promo.codeHelp') : undefined}
          value={f.code}
          onChangeText={(x) => editor.setForm({ code: x.toUpperCase().replace(/[^A-Z0-9]/g, '') })}
          autoCapitalize="characters"
          maxLength={20}
          disabled={ro || id !== 'new'}
          error={editor.problem === 'refused' && editor.message?.startsWith('Already used') ? editor.message : undefined}
        />
        <TextField label={t('promo.description')} value={f.description} onChangeText={(x) => editor.setForm({ description: x })} maxLength={120} disabled={ro} />
        <Text variant="label">{t('promo.campaign')}</Text>
        <View style={styles.chips}>
          <Chip selected={!f.campaignId} disabled={ro} onPress={() => editor.setForm({ campaignId: null })}>
            {t('promo.noCampaign')}
          </Chip>
          {(campaigns.data ?? []).map((c) => (
            <Chip key={c.id} selected={f.campaignId === c.id} disabled={ro} onPress={() => editor.setForm({ campaignId: c.id })}>
              {c.name}
            </Chip>
          ))}
        </View>
      </FormSection>
      <FormSection title={t('promo.discountSection')} error={percentError ? t('stf.oneIssue') : undefined}>
        <SegmentedControl
          label={t('promo.discountType')}
          options={[t('promo.percent'), t('promo.amount')]}
          value={f.discount.type === 'percent' ? t('promo.percent') : t('promo.amount')}
          onChange={(x) => !ro && editor.setForm({ discount: { ...f.discount, type: x === t('promo.percent') ? 'percent' : 'amount' } })}
        />
        {/* Percent is a whole percent; an amount is typed in dollars with cents (ST-13) and stored in cents. */}
        {f.discount.type === 'amount' ? (
          <MoneyField key={`m${v}`} label={t('promo.value')} dollars={f.discount.value / 100} onDollars={(x) => editor.setForm({ discount: { ...f.discount, value: Math.round((x ?? 0) * 100) } })} disabled={ro} />
        ) : (
          <IntField
            key={`p${v}`}
            label={t('promo.value')}
            value={f.discount.value}
            required
            min={1}
            error={percentError}
            disabled={ro}
            onValue={(n, ok) => (setLimitsOk((o) => ({ ...o, value: ok })), n !== null && editor.setForm({ discount: { ...f.discount, value: n } }))}
          />
        )}
      </FormSection>
      <FormSection title={t('promo.eligible')} summary={f.appliesLabel || t('promo.pickEligible')} error={fieldGap(editor, 'appliesTo', t('promo.pickEligible'))}>
        <SegmentedControl label={t('promo.eligibleKind')} options={KINDS.map((k) => t(`promo.kind.${k}`))} value={t(`promo.kind.${tab}`)} onChange={(x) => setKind(KINDS.find((k) => t(`promo.kind.${k}`) === x)!)} />
        <View style={styles.chips}>
          {!known && f.appliesTo && kindOf(f.appliesTo) === tab ? <Chip selected>{f.appliesLabel || f.appliesTo}</Chip> : null}
          {options.map((o) => (
            <Chip key={o.to} selected={f.appliesTo === o.to} icon={f.appliesTo === o.to ? 'check' : undefined} disabled={ro} onPress={() => pick(o.to, o.label)}>
              {o.label}
            </Chip>
          ))}
        </View>
      </FormSection>
      <FormSection title={t('promo.limits')} summary={[t('promo.perPersonN', { n: f.perPerson }), f.totalLimit ? t('promo.totalN', { n: f.totalLimit }) : t('promo.noLimit')].join(' · ')}>
        <View style={styles.row}>
          <View style={styles.flex}>
            <IntField key={`pp${v}`} label={t('promo.perPerson')} value={f.perPerson} required min={1} max={100} disabled={ro} onValue={(n, ok) => (setLimitsOk((o) => ({ ...o, per: ok })), ok && n !== null && editor.setForm({ perPerson: n }))} />
          </View>
          <View style={styles.flex}>
            <IntField key={`tl${v}`} label={t('promo.limit')} value={f.totalLimit} min={1} disabled={ro} onValue={(n, ok) => (setLimitsOk((o) => ({ ...o, total: ok })), ok && editor.setForm({ totalLimit: n }))} />
          </View>
        </View>
      </FormSection>
      <FormSection title={t('promo.dates')}>
        <DateTimeRange tz={timeZoneLabel(tz)}>
          <WallTimeField key={`s${v}`} label={t('ent.startsAt')} iso={f.startsAt} tz={tz} clearable disabled={ro} onValidity={setStartOk} onChange={(x) => editor.setForm({ startsAt: x })} />
          <WallTimeField
            key={`e${v}`}
            label={t('ent.endsAt')}
            iso={f.endsAt}
            tz={tz}
            clearable
            disabled={ro}
            error={fieldGap(editor, 'endsAt', t('cmp.endsBefore'))}
            onValidity={setEndOk}
            onChange={(x) => editor.setForm({ endsAt: x })}
          />
        </DateTimeRange>
      </FormSection>
    </EntityEditScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: space['3'] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space['2'] },
});
