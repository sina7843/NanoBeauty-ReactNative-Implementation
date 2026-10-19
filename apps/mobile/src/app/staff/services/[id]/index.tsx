import { categoryRowSchema, entityRowSchema, staffSummarySchema, type Price } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { z } from 'zod';
import { Banner, Button, Card, Chip, FormSection, ListGroup, ListRow, SegmentedControl, Skeleton, Switch, Text, TextField } from '../../../../components';
import { priceLabel } from '../../../../booking/summary';
import { useCatalog } from '../../../../content/queries';
import { t } from '../../../../i18n';
import { money } from '../../../../i18n/format';
import { useSettings } from '../../../../settings/useSettings';
import { useStaffQuery } from '../../../../staff/api';
import { EditorActions, EditorBanners, fieldGap } from '../../../../staff/EditorChrome';
import { EditorHeader } from '../../../../staff/EntityEditScreen';
import { IntField } from '../../../../staff/IntField';
import { ListTextField, splitCommas } from '../../../../staff/ListTextField';
import { MoneyField } from '../../../../staff/MoneyField';
import { PhotoField } from '../../../../staff/PhotoField';
import { StaffScreen, useTablet } from '../../../../staff/StaffScreen';
import { useServiceEditor } from '../../../../staff/useServiceEditor';

/** STF-03 price types. Promo prices come from live offers (NG-FE-9) and are never typed in; "Per unit" stays only for a service already priced that way. */
const KINDS: Exclude<Price['kind'], 'promo'>[] = ['fixed', 'from', 'range', 'consultation'];
const num = (v: number | null) => v ?? undefined;

/**
 * `/staff/services/[id]` — STF-03 (draft, invalid, conflict, offline, savefailed) with TAB-01 on tablets. The board's
 * sections; the header shows PublishState, "Saved 2 min ago" and the customer preview (N-STF-7); Save draft | Publish is
 * the phone footer (NG-ST-21); missing fields are marked where they are (N-STF-6).
 */
export default function ServiceEdit() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const editor = useServiceEditor(id);
  const tablet = useTablet();
  const categories = useStaffQuery(['categories'], '/v1/staff/categories', z.array(categoryRowSchema));
  const pros = useStaffQuery(['professionals', 'list', 'all', ''], '/v1/staff/professionals?filter=all', z.array(entityRowSchema));
  const summary = useStaffQuery(['summary'], '/v1/staff/summary', staffSummarySchema);
  const catalog = useCatalog();
  const settings = useSettings().data?.data.settings;
  const [durationOk, setDurationOk] = useState(true);
  const f = editor.form;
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
  const actions = { editor, name: f.name, secondApprover: !!summary.data?.secondApprover, blocked: !durationOk };
  const toggle = <K extends 'concerns' | 'professionals'>(key: K, v: string) => editor.setForm({ [key]: f[key].includes(v) ? f[key].filter((x) => x !== v) : [...f[key], v] } as Pick<typeof f, K>);
  const deposit = settings?.deposit;

  const preview = (
    <Card>
      <Text variant="overline" tone="inkMuted">
        {t('svc.preview')}
      </Text>
      <Text variant="titleLg">{f.name || t('stf.newService')}</Text>
      <Text variant="body">{[priceLabel(f.price, null), f.durationLabel].filter(Boolean).join(' · ')}</Text>
      {f.description ? (
        <Text variant="caption" tone="inkMuted" numberOfLines={4}>
          {f.description}
        </Text>
      ) : null}
    </Card>
  );

  return (
    <StaffScreen
      title={t('svc.edit')}
      back={back}
      headerRight={<EditorHeader state={s.state} updatedAt={s.updatedAt} preview={s.id === 'new' ? undefined : (`/treatments/${s.id}` as Href)} />}
      footer={<EditorActions {...actions} part="buttons" buttons="row" />}
      aside={
        <>
          {preview}
          {tablet ? <EditorActions {...actions} part="notices" /> : null}
        </>
      }
    >
      <EditorBanners editor={editor} />
      {tablet ? null : <EditorActions {...actions} part="notices" />}

      <FormSection title={t('svc.details')} summary={f.name}>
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
      <FormSection title={t('svc.categoryConcerns')} summary={categories.data?.find((c) => c.id === f.categoryId)?.name} error={fieldGap(editor, 'categoryId', t('svc.pickCategory'))} open={!f.categoryId}>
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
        <Text variant="label">{t('svc.concerns')}</Text>
        <View style={styles.chips}>
          {(catalog.data?.data.concerns ?? []).map((c) => (
            <Chip key={c.id} selected={f.concerns.includes(c.id)} disabled={ro} onPress={() => toggle('concerns', c.id)}>
              {c.name}
            </Chip>
          ))}
        </View>
      </FormSection>
      <FormSection title={t('svc.description')} summary={f.description ?? undefined} open={false}>
        <TextField label={t('svc.description')} value={f.description ?? ''} onChangeText={(v) => editor.setForm({ description: v || null })} multiline maxLength={2000} disabled={ro} />
      </FormSection>
      <FormSection title={t('svc.care')} summary={t('svc.careSteps', { count: f.care.length })} open={false}>
        <Text variant="caption" tone="inkMuted">
          {t('svc.careNote')}
        </Text>
      </FormSection>
      <FormSection title={t('svc.priceDuration')} summary={[priceLabel(f.price, null), f.durationMin ? `${f.durationMin} min` : null].filter(Boolean).join(' · ')} error={fieldGap(editor, 'durationMin')}>
        <SegmentedControl
          label={t('svc.priceType')}
          options={kinds.map((k) => t(`svc.kind.${k}`))}
          value={t(`svc.kind.${price.kind === 'promo' ? 'fixed' : price.kind}`)}
          onChange={(v) => !ro && setPrice({ kind: kinds.find((k) => t(`svc.kind.${k}`) === v)! })}
        />
        {price.kind === 'range' ? (
          <View style={styles.row}>
            <View style={styles.flex}>
              <MoneyField label={t('svc.min')} dollars={price.min} onDollars={(v) => setPrice({ min: num(v) })} disabled={ro} />
            </View>
            <View style={styles.flex}>
              <MoneyField label={t('svc.max')} dollars={price.max} onDollars={(v) => setPrice({ max: num(v) })} disabled={ro} />
            </View>
          </View>
        ) : price.kind !== 'consultation' ? (
          <View style={styles.row}>
            <View style={styles.flex}>
              <MoneyField label={t('svc.price')} dollars={price.amount} onDollars={(v) => setPrice({ amount: num(v) })} disabled={ro} />
            </View>
            {price.kind === 'perUnit' ? (
              <View style={styles.flex}>
                <TextField label={t('svc.unit')} value={price.unit ?? ''} onChangeText={(v) => setPrice({ unit: v })} disabled={ro} />
              </View>
            ) : null}
          </View>
        ) : null}
        <View style={styles.row}>
          <View style={styles.flex}>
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
          </View>
          <View style={styles.flex}>
            <TextField label={t('svc.durationLabel')} value={f.durationLabel ?? ''} onChangeText={(v) => editor.setForm({ durationLabel: v || null })} disabled={ro} />
          </View>
        </View>
      </FormSection>
      <FormSection title={t('svc.professionals')} summary={(pros.data ?? []).filter((p) => f.professionals.includes(p.id)).map((p) => p.name).join(', ') || t('pro.noServices')} open={false}>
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
      <FormSection title={t('svc.deposit')} summary={deposit ? t('svc.depositRule', { amount: money(deposit.amountCAD), over: money(deposit.overCAD) }) : t('svc.noDeposit')} open={false}>
        <Text variant="caption" tone="inkMuted">
          {t('svc.depositNote')}
        </Text>
      </FormSection>
      <PhotoField value={f.photo} onChange={(photo) => editor.setForm({ photo })} disabled={ro} error={fieldGap(editor, 'photo', t('photo.altText'))} open={fieldGap(editor, 'photo') !== undefined} />
      <FormSection title={t('svc.visibility')} open={false} summary={f.visibility === 'live' ? t('svc.bookable') : t('svc.notBookable')}>
        <Switch label={t('svc.bookable')} detail={t('svc.bookableSub')} value={f.visibility === 'live'} disabled={ro} onValueChange={(v) => editor.setForm({ visibility: v ? 'live' : 'unavailable' })} />
      </FormSection>
      {s.id !== 'new' ? (
        <ListGroup header={t('svc.faq')}>
          <ListRow title={t('svc.faq')} subtitle={t('svc.faqSummary', { count: f.faq.length })} onPress={() => router.push(`/staff/services/${s.id}/faq` as Href)} />
        </ListGroup>
      ) : null}
    </StaffScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space['2'] },
  row: { flexDirection: 'row', gap: space['3'] },
});
