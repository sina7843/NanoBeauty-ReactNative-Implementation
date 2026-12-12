import { PREPAY_DEFAULTS, type Prepay } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { Redirect } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAuth } from '../../../auth/AuthProvider';
import { Badge, Banner, Button, Card, FormSection, SegmentedControl, SettingRow, Skeleton, Switch, Text, TextField } from '../../../components';
import { OPACITY_DISABLED } from '../../../components/press';
import { t } from '../../../i18n';
import { money } from '../../../i18n/format';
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
        if (await s.save({ prepay: f })) setForm(null);
      }}
    >
      {t('pp.save')}
    </Button>
  ) : null;

  // A deposit method also needs its global switch (BUILD-BRIEF phase 1): off globally = off and disabled here.
  const method = (key: 'card' | 'wallets' | 'klarna' | 'affirm', label: string, globallyOn: boolean) => (
    <SettingRow
      key={key}
      label={label}
      detail={globallyOn ? undefined : t('pp.globalOff')}
      checked={globallyOn && f!.methods[key]}
      changed={is(`methods.${key}`)}
      disabled={locked || !globallyOn}
      onToggle={(v) => set({ methods: { ...f!.methods, [key]: v } })}
    />
  );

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
      {f && global ? (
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
          </FormSection>
          <FormSection title={t('pp.methods')}>
            {/* D-QA-04: card is always on globally. */}
            {method('card', t('pp.card'), true)}
            {method('wallets', t('pp.wallets'), global.applePay || global.googlePay)}
            {method('klarna', t('pp.klarna'), global.klarna)}
            {method('affirm', t('pp.affirm'), global.affirm)}
            <SettingRow
              label={t('pp.etransfer')}
              detail={t('pp.etransferDetail')}
              checked={f.etransfer.enabled}
              changed={is('etransfer.enabled')}
              disabled={locked}
              onToggle={(v) => set({ etransfer: { ...f.etransfer, enabled: v } })}
            />
            <MoneyField
              exact
              label={t('pp.financingMin')}
              dollars={f.financingMinCAD}
              onDollars={(v) => set({ financingMinCAD: v ?? 0 })}
              helper={is('financingMinCAD') ? t('rules.changed') : t('pp.financingHelp', { amount: money(f.financingMinCAD) })}
              error={fieldError('financingMinCAD')}
              disabled={locked}
            />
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
          </FormSection>
          <FormSection title={t('pp.limits')}>
            <SettingRow kind="stepper" label={t('pp.remind')} detail={t('pp.remindDetail')} value={f.remindUnbookedDays} unit="days" min={1} max={30} changed={is('remindUnbookedDays')} disabled={locked} onStep={(n) => set({ remindUnbookedDays: n })} />
            <SettingRow kind="stepper" label={t('pp.expire')} detail={t('pp.expireDetail')} value={f.etransfer.expireDays} unit="days" min={1} max={30} changed={is('etransfer.expireDays')} disabled={locked} onStep={(n) => set({ etransfer: { ...f.etransfer, expireDays: n } })} />
          </FormSection>
        </>
      ) : (
        <Skeleton lines={8} media={false} />
      )}
    </StaffScreen>
  );
}

const styles = StyleSheet.create({
  start: { alignItems: 'flex-start' },
  gate: { gap: space['2'] },
  disabled: { opacity: OPACITY_DISABLED },
});
