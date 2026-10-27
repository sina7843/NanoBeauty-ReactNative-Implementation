import { GIFT_DESIGN_KEYS } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Chip, Dialog, FormSection, GiftDesignPicker, SettingRow, Skeleton, Text } from '../../../components';
import { t, type StringKey } from '../../../i18n';
import { money } from '../../../i18n/format';
import { EditorHeader } from '../../../staff/EntityEditScreen';
import { MoneyField } from '../../../staff/MoneyField';
import { SettingsBanners } from '../../../staff/SettingsChrome';
import { StaffScreen } from '../../../staff/StaffScreen';
import { useSettingsSave } from '../../../staff/useSettingsSave';

type Form = { presets: number[]; min: number | null; max: number | null; hidden: string[]; refundDays: number };

/**
 * `/staff/gift-cards/settings` — STF-17 (ready, invalid, offline, saved, savefailed): Preset amounts as chips with
 * Add, Custom amount Minimum / Maximum (checked here and by the server, NG-ST-5), Designs as the customer
 * GiftDesignPicker where a tap hides a face (NG-ST-18), Terms with Expiry locked off (BC law) and the refund window
 * stepper. Unknown design keys can't be typed in.
 */
export default function GiftSettings() {
  const s = useSettingsSave('/v1/staff/settings/gifts');
  const gift = s.settings?.settings.gift;
  const [form, setForm] = useState<Form | null>(null);
  const [adding, setAdding] = useState<number | null | undefined>(undefined);
  const f: Form | null =
    form ??
    (gift && s.settings
      ? {
          presets: gift.presetsCAD,
          min: gift.customRangeCAD[0],
          max: gift.customRangeCAD[1],
          hidden: GIFT_DESIGN_KEYS.filter((k) => !gift.designs.includes(k)),
          refundDays: s.settings.settings.giftRefundDays,
        }
      : null);
  const ro = s.readOnly;
  const set = (patch: Partial<Form>) => {
    s.pin();
    if (f) setForm({ ...f, ...patch });
  };
  const rangeError = f && f.min !== null && f.max !== null && f.max <= f.min ? t('giftops.maxMoreThanMin') : s.field === 'gift.customRangeCAD.1' ? (s.message ?? undefined) : undefined;
  const presetError = f && f.min !== null && f.max !== null && f.presets.some((p) => p < f.min! || p > f.max!) ? t('giftops.presetsInRange') : s.field === 'gift.presetsCAD' ? (s.message ?? undefined) : undefined;
  const designs = GIFT_DESIGN_KEYS.map((k) => ({ key: k, name: t(`gift.design.${k}` as StringKey) }));
  const visible = f ? GIFT_DESIGN_KEYS.filter((k) => !f.hidden.includes(k)) : [];
  const designError = f && !visible.length ? t('giftops.keepOne') : s.field === 'gift.designs' ? (s.message ?? undefined) : undefined;
  const blocked = !f || f.min === null || f.max === null || !!rangeError || !!presetError || !!designError || !f.presets.length;
  return (
    <StaffScreen
      // R4-SEL-12: STF-17 is titled "Gift cards" (the entry row keeps "Gift card settings").
      title={t('stf.giftCards')}
      headerRight={<EditorHeader state="live" detail={t('stf.ownerOnly')} preview="/wallet/gift/value" />}
      footer={
        f ? (
          <Button
            fullWidth
            loading={s.busy}
            disabled={ro || blocked || !form}
            onPress={async () => {
              const ok = await s.save({ gift: { presetsCAD: [...f.presets].sort((a, b) => a - b), customRangeCAD: [f.min, f.max], expiry: null, designs: visible }, giftRefundDays: f.refundDays });
              if (ok) setForm(null);
            }}
          >
            {t('giftops.saveSettings')}
          </Button>
        ) : undefined
      }
    >
      <SettingsBanners problem={s.problem} message={s.field ? null : s.message} conflict={s.conflict} notice={s.notice} reload={() => (setForm(null), s.reload())} />
      {f ? (
        <>
          <FormSection title={t('gift.presets')} summary={f.presets.map((p) => money(p)).join(' · ')} error={presetError}>
            <Text variant="label">{t('giftops.presetsHelp')}</Text>
            <View style={styles.chips}>
              {[...f.presets]
                .sort((a, b) => a - b)
                .map((p) => (
                  <Chip key={p} icon="x" disabled={ro || f.presets.length <= 1} onPress={() => set({ presets: f.presets.filter((x) => x !== p) })}>
                    {money(p)}
                  </Chip>
                ))}
              <Chip icon="plus" disabled={ro || f.presets.length >= 6} onPress={() => setAdding(null)}>
                {t('giftops.add')}
              </Chip>
            </View>
          </FormSection>
          <FormSection title={t('giftops.custom')} summary={f.min !== null && f.max !== null ? `${money(f.min)} – ${money(f.max)}` : undefined} error={rangeError ? t('stf.checkRange') : undefined}>
            <View style={styles.row}>
              <View style={styles.flex}>
                <MoneyField label={t('giftops.min')} dollars={f.min} onDollars={(v) => set({ min: v })} disabled={ro} />
              </View>
              <View style={styles.flex}>
                <MoneyField label={t('giftops.max')} dollars={f.max} onDollars={(v) => set({ max: v })} error={rangeError} disabled={ro} />
              </View>
            </View>
          </FormSection>
          <FormSection title={t('giftops.designs')} error={designError}>
            <GiftDesignPicker designs={designs} hidden={f.hidden} onSelect={(k) => !ro && set({ hidden: f.hidden.includes(k) ? f.hidden.filter((x) => x !== k) : [...f.hidden, k] })} />
            <Text variant="caption" tone="inkMuted">
              {t('giftops.designsHelp')}
            </Text>
          </FormSection>
          <FormSection title={t('giftops.terms')}>
            <SettingRow label={t('giftops.expiry')} detail={t('giftops.noExpiry')} kind="value" value={t('giftops.alwaysOff')} locked={t('giftops.alwaysOff')} />
            <SettingRow label={t('giftops.refundWindow')} detail={t('giftops.refundHelp')} kind="stepper" value={f.refundDays} unit={t('giftops.days')} min={0} max={365} onStep={(n) => !ro && set({ refundDays: n })} />
          </FormSection>
        </>
      ) : (
        <Skeleton lines={5} media={false} />
      )}
      <Dialog
        visible={adding !== undefined}
        title={t('giftops.addTitle')}
        confirmLabel={t('giftops.add')}
        cancelLabel={t('common.cancel')}
        onCancel={() => setAdding(undefined)}
        onConfirm={() => {
          if (f && adding && !f.presets.includes(adding)) set({ presets: [...f.presets, adding] });
          setAdding(undefined);
        }}
      >
        <MoneyField label={t('giftops.amount')} dollars={adding ?? null} onDollars={(v) => setAdding(v)} />
      </Dialog>
    </StaffScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: space['3'] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space['2'] },
});
