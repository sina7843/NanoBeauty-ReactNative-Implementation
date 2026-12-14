import { staffServiceRowSchema, type PackageDraft } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { z } from 'zod';
import { Chip, FormSection, PackageBalance, plainText, SimpleTextEditor, Switch, Text, TextField } from '../../../components';
import { money } from '../../../i18n/format';
import { t } from '../../../i18n';
import { useStaffQuery } from '../../../staff/api';
import { fieldGap } from '../../../staff/EditorChrome';
import { EntityEditScreen } from '../../../staff/EntityEditScreen';
import { IntField } from '../../../staff/IntField';
import { splitLines } from '../../../staff/ListTextField';
import { MoneyField } from '../../../staff/MoneyField';
import { PhotoField } from '../../../staff/PhotoField';
import { useTwoColumns } from '../../../staff/StaffScreen';
import { useEntityEditor } from '../../../staff/useEntityEditor';

const dollars = (cents: number | null) => (cents === null ? null : cents / 100);
const cents = (v: number | null) => (v === null ? null : Math.round(v * 100));

/** "$200 (14%)" when the price is below the regular value; null when there is nothing to show (NG-ST-17). */
export function savingShown(priceCents: number, regularCents: number | null): { text: string; ok: boolean } | null {
  if (regularCents === null || regularCents <= 0) return null;
  if (priceCents >= regularCents) return { text: '', ok: false };
  return { text: `${money((regularCents - priceCents) / 100)} (${Math.round(((regularCents - priceCents) / regularCents) * 100)}%)`, ok: true };
}

/**
 * `/staff/packages/[id]` — STF-16 / TAB-03. Sections Treatment, Sessions and price, Validity, Terms, Photo (N-SEL-5);
 * the aside previews the customer's PackageBalance (N-DS-6). Price and session changes are high-risk (D35); owners keep
 * using what they bought.
 */
export default function PackageEdit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const editor = useEntityEditor<PackageDraft>('packages', id);
  const services = useStaffQuery(['services', 'live', ''], '/v1/staff/services?filter=live', z.array(staffServiceRowSchema));
  const f = editor.form;
  const s = editor.service;
  const ro = editor.readOnly || s?.state === 'archived';
  const cols = useTwoColumns() ? 2 : 1;
  const termsText = (f?.terms ?? []).map((x) => `• ${x}`).join('\n');
  const [bad, setBad] = useState<Record<string, boolean>>({});
  const mark = (field: string) => (_: unknown, ok: boolean) => setBad((b) => ({ ...b, [field]: !ok }));
  const service = services.data?.find((x) => x.id === f?.serviceId);
  const single = service?.price.kind === 'fixed' ? service.price.amount : null;
  const saving = f ? savingShown(f.priceCents, f.regularCents) : null;
  const savingError = saving && !saving.ok ? t('pkg.savingError') : undefined;
  return (
    <EntityEditScreen
      editor={editor}
      title={t('pkg.edit')}
      back={{ to: '/staff/packages', label: t('stf.packages') }}
      name={f?.name ?? ''}
      publishPermission="selling.publish"
      customerPreview="/wallet/buy-package"
      missingTitle="pkg.missingTitle"
      missingBody="count"
      liveNote={{ title: t('pkg.liveTitle'), body: t('pkg.liveBody') }}
      blocked={Object.values(bad).some(Boolean) || !!savingError || termsText.length > 400}
      preview={f ? <PackageBalance name={f.name || t('pkg.new')} total={f.sessions} used={0} expires={f.validityMonths ? t('pkg.validFor', { n: f.validityMonths }) : undefined} /> : null}
    >
      {f ? (
        <>
          <FormSection title={t('pkg.treatment')} summary={service?.name} error={fieldGap(editor, 'serviceId', t('pkg.pickTreatment'))} columns={cols}>
            <View style={styles.cell}>
              <Text variant="label">{t('pkg.treatment')}</Text>
              <View style={styles.chips}>
                {(services.data ?? []).map((x) => (
                  <Chip key={x.id} selected={f.serviceId === x.id} disabled={ro} onPress={() => editor.setForm({ serviceId: x.id })}>
                    {x.name}
                  </Chip>
                ))}
              </View>
            </View>
            <TextField label={t('pkg.name')} value={f.name} onChangeText={(v) => editor.setForm({ name: v })} maxLength={80} disabled={ro} />
          </FormSection>
          {/* TAB-03: Sessions | Price, Regular value | Saving shown (R4-DS-3). */}
          <FormSection title={t('pkg.sessionsPrice')} error={savingError ? t('stf.oneIssue') : undefined} columns={cols}>
            <IntField label={t('pkg.sessions')} value={f.sessions} min={1} max={50} required disabled={ro} onValue={(n, ok) => (mark('sessions')(n, ok), ok && n !== null && editor.setForm({ sessions: n }))} />
            <MoneyField label={t('pkg.price')} dollars={dollars(f.priceCents)} onDollars={(v) => editor.setForm({ priceCents: cents(v) ?? 0 })} disabled={ro} />
            <MoneyField
              label={t('pkg.regular')}
              helper={single !== null && single !== undefined ? t('pkg.regularHelper', { n: f.sessions, price: money(single) }) : undefined}
              dollars={dollars(f.regularCents)}
              onDollars={(v) => editor.setForm({ regularCents: cents(v) })}
              disabled={ro}
            />
            <TextField label={t('pkg.saving')} value={saving?.text ?? ''} error={savingError} disabled />
          </FormSection>
          <FormSection title={t('pkg.validitySection')} summary={f.validityMonths ? t('pkg.validitySummary', { n: f.validityMonths }) : t('pkg.noValidity')} open={false} columns={cols}>
            <IntField label={t('pkg.validity')} value={f.validityMonths} min={1} max={60} disabled={ro} onValue={(n, ok) => (mark('validity')(n, ok), ok && editor.setForm({ validityMonths: n }))} />
            <Switch label={t('pkg.sellable')} detail={t('pkg.sellableSub')} value={f.visibility === 'live'} disabled={ro} onValueChange={(v) => editor.setForm({ visibility: v ? 'live' : 'unavailable' })} />
          </FormSection>
          <FormSection title={t('ent.terms')} summary={f.terms[0] && plainText(f.terms[0])} error={fieldGap(editor, 'terms', t('pkg.addTerms'))} open={!f.terms.length}>
            {/* TAB-03 Terms: SimpleTextEditor, one bullet per term (R4-DS-4). */}
            <SimpleTextEditor
              label={t('ent.terms')}
              value={termsText}
              onChangeText={(v) => editor.setForm({ terms: splitLines(v).map((l) => l.replace(/^•\s*/, '')).filter(Boolean) })}
              max={400}
              rows={3}
              disabled={ro}
            />
          </FormSection>
          <PhotoField value={f.photo ?? null} onChange={(photo) => editor.setForm({ photo })} disabled={ro} error={fieldGap(editor, 'photo', t('photo.altText'))} open={false} />
        </>
      ) : null}
    </EntityEditScreen>
  );
}

const styles = StyleSheet.create({
  cell: { gap: space['2'] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space['2'] },
});
