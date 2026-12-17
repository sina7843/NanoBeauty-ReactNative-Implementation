import { PREPAY_DEFAULTS, type Prepay } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { Redirect } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAuth } from '../../../auth/AuthProvider';
import { Badge, Banner, Button, Card, FormSection, Icon, SegmentedControl, SettingRow, Skeleton, Switch, Text, TextField } from '../../../components';
import { OPACITY_DISABLED } from '../../../components/press';
import { t } from '../../../i18n';
import { moneyExact } from '../../../i18n/format';
import { EditorHeader } from '../../../staff/EntityEditScreen';
import { MoneyField } from '../../../staff/MoneyField';
import { SettingsBanners } from '../../../staff/SettingsChrome';
import { StaffScreen } from '../../../staff/StaffScreen';
import { useSettingsSave } from '../../../staff/useSettingsSave';

const GATES = ['confirm', 'none'] as const;

/** Every leaf of the form ("methods.klarna" → true), so each edit counts and is marked on its own (N-SEL-12). */
const leaves = (o: object, prefix = ''): [string, unknown][] =>
  Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? leaves(v, `${prefix}${k}.`) : [[`${prefix}${k}`, v] as [string, unknown]]));
export function prepayChanges(live: Prepay, form: Prepay): string[] {
  const before = new Map(leaves(live));
  return leaves(form)
    .filter(([k, v]) => before.get(k) !== v)
    .map(([k]) => k);
}

/**
 * `/staff/settings/prepay` — STF-46 (ready / changed / off), Owner only (`rules.manage`). The same versioned save,
 * conflict, offline and save-failed patterns as STF-32. A method switched off in STF-32 "Payment methods" can't be
 * offered for deposits, so its row shows off and disabled with the reason. NO_PAYMENT_METHOD (no real way to pay
 * yet) is the server's refusal, shown in the save-failed Banner with the board's copy.
 */
/** The STF-46 note's example: what a $1,000.00 visit costs with Klarna or Affirm, `ceil((p + fixed) × 10000 / (10000 − bp))` in cents. A preview of the typed settings only; the API's `orderTotal()` is what customers are charged. */
export function feeExample(percent: number, fixedCAD: number, priceCAD = 1000): number {
  const bp = Math.round(percent * 100);
  return Math.ceil((Math.round(priceCAD * 100) + Math.round(fixedCAD * 100)) * 10000 / (10000 - bp)) / 100;
}

/**
 * `/staff/settings/prepay` — STF-46 "Pay before booking" (NANO-17: deposit, pay in full, pay over time with the
 * processing fee; ready / changed / off), Owner only (`rules.manage`). The same versioned save, conflict, offline and
 * save-failed patterns as STF-32. A method switched off in STF-32 "Payment methods" can't be offered, so its row shows
 * off and disabled with the reason. NO_PAYMENT_METHOD is the server's refusal, shown with the board's copy; a 422 names
 * the field (`prepay.financing.fee.percent`, …) and the message shows under it.
 */
export default function PrepaySettings() {
  const { me } = useAuth();
  const s = useSettingsSave('/v1/staff/settings/prepay');
  const [form, setForm] = useState<Prepay | null>(null);
  const live = s.settings ? (s.settings.settings.prepay ?? PREPAY_DEFAULTS) : null;
  const f = form ?? live;
  const changed = form && live ? prepayChanges(live, form) : [];
  if (me && !me.permissions.includes('rules.manage')) return <Redirect href={{ pathname: '/staff/denied', params: { permission: 'rules.manage', section: t('rules.prepay') } }} />;

  const ro = s.readOnly;
  const off = !f?.enabled;
  const locked = ro || off;
  const global = s.settings?.settings.paymentMethods;
  const sample = !!s.settings?.settings.sample;
  const is = (k: string) => changed.includes(k);
  const fieldError = (k: string) => (s.field === `prepay.${k}` ? (s.message ?? undefined) : undefined);
  const set = (patch: Partial<Prepay>) => {
    s.pin();
    if (f) setForm({ ...f, ...patch });
  };
  const noMethod = s.code === 'NO_PAYMENT_METHOD';

  const save = f ? (
    <Button
      fullWidth
      loading={s.busy}
      disabled={ro || !changed.length}
      onPress={async () => {
        // `financingMinCAD` is retired (0023): never sent back; the API ignores it from older apps.
        const { financingMinCAD: _retired, ...prepay } = f;
        if (await s.save({ prepay })) setForm(null);
      }}
    >
      {t('pp.save')}
    </Button>
  ) : null;

  const row = (label: string, checked: boolean, changedKey: string, onToggle: (v: boolean) => void, opts: { detail?: string; disabled?: boolean } = {}) => (
    <SettingRow key={changedKey} label={label} detail={opts.detail} checked={checked} changed={is(changedKey)} disabled={locked || !!opts.disabled} onToggle={onToggle} />
  );
  const wallets = !!global && (global.applePay || global.googlePay);
  const fin = f?.financing;
  const feeOn = !!fin?.fee.enabled;

  return (
    <StaffScreen title={t('rules.prepay')} back={{ to: '/staff/settings/rules', label: t('stf.rules') }} footer={save} headerRight={<EditorHeader state="live" detail={t('stf.ownerOnly')} />}>
      {noMethod ? (
        <Banner tone="danger" title={t('pp.noMethodTitle')}>
          {t('pp.noMethodBody')}
        </Banner>
      ) : (
        <SettingsBanners problem={s.problem} message={s.message} conflict={s.conflict} notice={s.notice} reload={() => (setForm(null), s.reload())} />
      )}
      {changed.length ? (
        <Banner tone="info" title={t('rules.unsaved', { count: changed.length })}>
          {t('pp.unsavedBody')}
        </Banner>
      ) : null}
      {f && fin && global ? (
        <>
          <Card>
            <Switch label={t('pp.master')} detail={t('pp.masterDetail')} value={f.enabled} disabled={ro} onValueChange={(v) => set({ enabled: v })} />
          </Card>
          {off ? (
            <Banner tone="info" title={t('pp.offTitle')}>
              {t('pp.offBody')}
            </Banner>
          ) : null}
          {sample ? (
            <View style={styles.start}>
              <Badge tone="sample">{t('pp.sample')}</Badge>
            </View>
          ) : null}
          <FormSection title={t('pp.deposit')}>
            <MoneyField exact label={t('pp.amount')} dollars={f.amountCAD} onDollars={(v) => set({ amountCAD: v ?? 0 })} helper={is('amountCAD') ? t('rules.changed') : t('pp.amountHelp')} error={fieldError('amountCAD')} disabled={locked} />
            {row(t('pp.etransfer'), f.etransfer.enabled, 'etransfer.enabled', (v) => set({ etransfer: { ...f.etransfer, enabled: v } }), { detail: t('pp.etransferDetail') })}
            {/* D-QA-04: card is always on globally. Klarna / Affirm are not deposit methods (D-QA-68). */}
            {row(t('pp.card'), f.methods.card, 'methods.card', (v) => set({ methods: { ...f.methods, card: v } }))}
            {row(t('pp.wallets'), wallets && f.methods.wallets, 'methods.wallets', (v) => set({ methods: { ...f.methods, wallets: v } }), {
              detail: !wallets ? t('pp.globalOff') : f.methods.wallets ? undefined : t('pp.walletsDepOff'),
              disabled: !wallets,
            })}
          </FormSection>
          <FormSection title={t('pp.full')}>
            {row(t('pp.fullSwitch'), f.payInFull.enabled, 'payInFull.enabled', (v) => set({ payInFull: { ...f.payInFull, enabled: v } }), { detail: t('pp.fullSwitchDetail') })}
            {row(t('pp.card'), f.payInFull.card, 'payInFull.card', (v) => set({ payInFull: { ...f.payInFull, card: v } }), { disabled: !f.payInFull.enabled })}
            {row(t('pp.wallets'), wallets && f.payInFull.wallets, 'payInFull.wallets', (v) => set({ payInFull: { ...f.payInFull, wallets: v } }), {
              detail: wallets ? undefined : t('pp.globalOff'),
              disabled: !wallets || !f.payInFull.enabled,
            })}
            {row(t('pp.etransfer'), f.payInFull.etransfer, 'payInFull.etransfer', (v) => set({ payInFull: { ...f.payInFull, etransfer: v } }), { disabled: !f.payInFull.enabled })}
          </FormSection>
          <FormSection title={t('pp.over')}>
            {row(t('pp.klarna'), global.klarna && fin.klarna, 'financing.klarna', (v) => set({ financing: { ...fin, klarna: v } }), { detail: global.klarna ? undefined : t('pp.globalOff'), disabled: !global.klarna })}
            {row(t('pp.affirm'), global.affirm && fin.affirm, 'financing.affirm', (v) => set({ financing: { ...fin, affirm: v } }), { detail: global.affirm ? t('pp.affirmDetail') : t('pp.globalOff'), disabled: !global.affirm })}
            <MoneyField
              exact
              label={t('pp.offerFrom')}
              dollars={fin.offerFromCAD}
              onDollars={(v) => set({ financing: { ...fin, offerFromCAD: v ?? 0 } })}
              helper={is('financing.offerFromCAD') ? t('rules.changed') : t('pp.offerFromHelp')}
              error={fieldError('financing.offerFromCAD')}
              disabled={locked}
            />
            <MoneyField
              exact
              label={t('pp.highlightFrom')}
              dollars={fin.highlightFromCAD}
              onDollars={(v) => set({ financing: { ...fin, highlightFromCAD: v ?? 0 } })}
              helper={is('financing.highlightFromCAD') ? t('rules.changed') : t('pp.highlightFromHelp')}
              error={fieldError('financing.highlightFromCAD')}
              disabled={locked}
            />
            {row(t('pp.fee'), feeOn, 'financing.fee.enabled', (v) => set({ financing: { ...fin, fee: { ...fin.fee, enabled: v } } }), { detail: t('pp.feeDetail') })}
            {feeOn ? (
              <>
                <MoneyField
                  percent
                  label={t('pp.feeRate')}
                  dollars={fin.fee.percent}
                  onDollars={(v) => set({ financing: { ...fin, fee: { ...fin.fee, percent: v ?? 0 } } })}
                  helper={is('financing.fee.percent') ? t('rules.changed') : t('pp.feeRateHelp')}
                  error={fieldError('financing.fee.percent')}
                  disabled={locked}
                />
                <MoneyField
                  exact
                  label={t('pp.feeFixed')}
                  dollars={fin.fee.fixedCAD}
                  onDollars={(v) => set({ financing: { ...fin, fee: { ...fin.fee, fixedCAD: v ?? 0 } } })}
                  helper={is('financing.fee.fixedCAD') ? t('rules.changed') : t('pp.feeFixedHelp')}
                  error={fieldError('financing.fee.fixedCAD')}
                  disabled={locked}
                />
              </>
            ) : null}
            <View style={styles.note}>
              <Icon name="info" size={16} tone="inkMuted" />
              <Text variant="caption" tone="inkMuted" style={styles.flex} testID="pp-fee-note">
                {feeOn ? t('pp.feeNote', { price: moneyExact(1000), charged: moneyExact(feeExample(fin.fee.percent, fin.fee.fixedCAD)) }) : t('pp.feeNoteOff')}
              </Text>
            </View>
          </FormSection>
          <FormSection title={t('pp.etransfers')}>
            <TextField
              label={t('pp.email')}
              value={f.etransfer.email ?? ''}
              helper={is('etransfer.email') ? t('rules.changed') : undefined}
              error={fieldError('etransfer.email')}
              disabled={locked}
              onChangeText={(v) => set({ etransfer: { ...f.etransfer, email: v.trim() ? v : null } })}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
            />
            {sample ? (
              <View style={styles.start}>
                <Badge tone="sample">{t('pp.emailSample')}</Badge>
              </View>
            ) : null}
            <View style={[styles.gate, locked && styles.disabled]} pointerEvents={locked ? 'none' : 'auto'} aria-disabled={locked}>
              <Text variant="label">{t('pp.gate')}</Text>
              <SegmentedControl
                label={t('pp.gate')}
                options={GATES.map((g) => t(`pp.gate.${g}`))}
                value={t(`pp.gate.${f.etransfer.gate}`)}
                onChange={(v) => !locked && set({ etransfer: { ...f.etransfer, gate: GATES.find((g) => t(`pp.gate.${g}`) === v)! } })}
              />
            </View>
            <SettingRow kind="stepper" label={t('pp.expire')} detail={t('pp.expireDetail')} value={f.etransfer.expireDays} unit={t(f.etransfer.expireDays === 1 ? 'pp.day' : 'pp.days')} min={1} max={30} changed={is('etransfer.expireDays')} disabled={locked} onStep={(n) => set({ etransfer: { ...f.etransfer, expireDays: n } })} />
          </FormSection>
          <FormSection title={t('pp.reminders')}>
            <SettingRow kind="stepper" label={t('pp.remind')} detail={t('pp.remindDetail')} value={f.remindUnbookedDays} unit={t(f.remindUnbookedDays === 1 ? 'pp.day' : 'pp.days')} min={1} max={30} changed={is('remindUnbookedDays')} disabled={locked} onStep={(n) => set({ remindUnbookedDays: n })} />
          </FormSection>
        </>
      ) : (
        <Skeleton lines={8} media={false} />
      )}
    </StaffScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  note: { flexDirection: 'row', alignItems: 'flex-start', gap: space['2'] },
  start: { alignItems: 'flex-start' },
  gate: { gap: space['2'] },
  disabled: { opacity: OPACITY_DISABLED },
});
