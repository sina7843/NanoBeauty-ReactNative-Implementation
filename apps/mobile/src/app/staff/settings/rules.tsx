import type { Features, Settings } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Banner, Button, Card, FormSection, SampleBadge, SegmentedControl, Skeleton, Switch, Text, TextField } from '../../../components';
import { t } from '../../../i18n';
import { EditorHeader } from '../../../staff/EntityEditScreen';
import { IntField } from '../../../staff/IntField';
import { centsOf, typeMoney } from '../../../staff/money';
import { SettingsBanners } from '../../../staff/SettingsChrome';
import { StaffScreen, useTablet } from '../../../staff/StaffScreen';
import { useSettingsSave } from '../../../staff/useSettingsSave';

const OUTCOMES = ['keepDeposit', 'credit', 'none'] as const;
const SENDERS = ['fresha', 'app'] as const;
const METHODS = [
  ['card', 'Card'],
  ['applePay', 'Apple Pay'],
  ['googlePay', 'Google Pay'],
  ['klarna', 'Klarna'],
  ['affirm', 'Affirm'],
] as const;
/** The settings this screen saves; `changedKeys` compares only these. */
const SAVED = ['bookingMode', 'deposit', 'freeChangeHours', 'lateCancelOutcome', 'lateChangeOutcome', 'noShowOutcome', 'slotHoldMinutes', 'slotHoldWarningMinutes', 'paymentMethods', 'financingLine', 'consultation', 'secondApprover', 'ratingLine', 'deletionGraceDays', 'reminderSender', 'reminderHours', 'quietHours'] as const;
const num = (v: string, fallback = 0) => {
  const c = centsOf(v);
  return c === null ? fallback : c / 100;
};
const hoursOf = (v: string) => v.split(',').map((x) => Number.parseInt(x.trim(), 10)).filter((n) => n > 0 && n <= 168).slice(0, 3);

/** STF-32 changed: which saved settings (and feature flags) differ from what is live (N-SEL-12). */
export function changedKeys(live: { settings: Settings; features: Features }, form: { settings: Settings; features: Features }): string[] {
  const out: string[] = SAVED.filter((k) => JSON.stringify(live.settings[k]) !== JSON.stringify(form.settings[k]));
  if (JSON.stringify(live.features) !== JSON.stringify(form.features)) out.push('features');
  return out;
}

/**
 * `/staff/settings/rules` — STF-32 / TAB-05 (ready, changed, offline). Booking, Payment methods, Deposit, Approvals,
 * Reminders and Features as sections (two per row on tablets); edits show "N unsaved changes" and each changed row says
 * so; the aside explains what changes (N-SEL-12, N-DS-9). Saved rules apply to new bookings and purchases without an
 * app update; in-app booking stays locked (D33).
 */
export default function Rules() {
  const s = useSettingsSave('/v1/staff/settings/rules');
  const tablet = useTablet();
  const [form, setForm] = useState<{ settings: Settings; features: Features } | null>(null);
  const live = s.settings ? { settings: s.settings.settings, features: s.settings.features } : null;
  const f = form ?? live;
  const ro = s.readOnly;
  const [bad, setBad] = useState<Record<string, boolean>>({});
  // Text while typing (ST-1, ST-13): money keeps "25." and "49.9"; the reminder list keeps commas and spaces. Parsed on save.
  const [raw, setRaw] = useState<Record<string, string>>({});
  const changed = form && live ? changedKeys(live, form) : [];
  const mark = (key: string) => (changed.includes(key) ? t('rules.changed') : undefined);
  const set = (patch: Partial<Settings>) => {
    s.pin();
    if (f) setForm({ ...f, settings: { ...f.settings, ...patch } });
  };
  const int = (key: keyof Settings, label: string, value: number, min: number, max: number) => (
    <IntField
      key={`${key}-${s.settings?.version}`}
      label={label}
      value={value}
      min={min}
      max={max}
      required
      helper={mark(key)}
      disabled={ro}
      onValue={(n, ok) => (setBad((b) => ({ ...b, [key]: !ok })), ok && n !== null && set({ [key]: n } as Partial<Settings>))}
    />
  );
  const money = (key: string, label: string, value: number, apply: (n: number) => void, changedKey: string) => (
    <TextField
      label={label}
      value={raw[key] ?? String(value)}
      helper={mark(changedKey)}
      onChangeText={(v) => {
        const text = typeMoney(v);
        setRaw({ ...raw, [key]: text });
        apply(num(text));
      }}
      keyboardType="decimal-pad"
      disabled={ro}
    />
  );
  const outcome = (label: string, key: 'lateCancelOutcome' | 'lateChangeOutcome' | 'noShowOutcome') =>
    f ? (
      <>
        <SegmentedControl label={label} options={OUTCOMES.map((o) => t(`rules.outcome.${o}`))} value={t(`rules.outcome.${f.settings[key]}`)} onChange={(v) => !ro && set({ [key]: OUTCOMES.find((o) => t(`rules.outcome.${o}`) === v)! })} />
        {mark(key) ? (
          <Text variant="caption" tone="warning">
            {mark(key)}
          </Text>
        ) : null}
      </>
    ) : null;

  const saveButton = f ? (
    <Button
      fullWidth
      loading={s.busy}
      disabled={ro || !changed.length || Object.values(bad).some(Boolean)}
      onPress={async () => {
        const settings = Object.fromEntries(SAVED.map((k) => [k, f.settings[k]])) as Partial<Settings>;
        const ok = await s.save({ settings: { ...settings, paymentMethods: { ...f.settings.paymentMethods, card: true } }, features: f.features });
        if (ok) {
          setForm(null);
          setRaw({});
        }
      }}
    >
      {t('rules.save')}
    </Button>
  ) : null;
  const aside = f ? (
    <Card>
      <Text variant="overline" tone="inkMuted">
        {t('rules.whatChanges')}
      </Text>
      <Text variant="body">{t('rules.whatChangesBody')}</Text>
      <Banner tone="info" title={t('rules.usedByTitle')}>
        {t('rules.usedByBody')}
      </Banner>
    </Card>
  ) : null;

  const sections: ReactNode[] = f
    ? [
        <FormSection key="booking" title={t('rules.booking')}>
          <TextField label={t('rules.mode')} value={t('rules.handoff')} disabled helper={t('rules.inappLocked')} />
          {int('freeChangeHours', t('rules.freeHours'), f.settings.freeChangeHours, 0, 168)}
          {outcome(t('rules.lateCancel'), 'lateCancelOutcome')}
          {outcome(t('rules.lateChange'), 'lateChangeOutcome')}
          {outcome(t('rules.noShow'), 'noShowOutcome')}
          {int('slotHoldMinutes', t('rules.holdMinutes'), f.settings.slotHoldMinutes, 1, 120)}
          {int('slotHoldWarningMinutes', t('rules.holdWarning'), f.settings.slotHoldWarningMinutes, 0, 119)}
          {money('consultation', t('rules.consultation'), f.settings.consultation.priceCAD, (n) => set({ consultation: { ...f.settings.consultation, priceCAD: n } }), 'consultation')}
          <Switch label={t('rules.consultationCredited')} value={f.settings.consultation.credited} disabled={ro} onValueChange={(v) => set({ consultation: { ...f.settings.consultation, credited: v } })} />
        </FormSection>,
        <FormSection key="payments" title={t('rules.payments')}>
          {METHODS.map(([key, label]) =>
            key === 'card' ? (
              // D-QA-04: card payments are always on; the row is locked.
              <Switch key={key} label={label} value locked onValueChange={() => undefined} />
            ) : (
              <Switch key={key} label={label} detail={mark('paymentMethods')} value={f.settings.paymentMethods[key]} disabled={ro} onValueChange={(v) => set({ paymentMethods: { ...f.settings.paymentMethods, [key]: v } })} />
            ),
          )}
          <Switch label={t('rules.financing')} detail={mark('financingLine')} value={f.settings.financingLine.on} disabled={ro} onValueChange={(v) => set({ financingLine: { ...f.settings.financingLine, on: v } })} />
          {f.settings.financingLine.on ? money('financingMin', t('rules.financingMin'), f.settings.financingLine.minCAD, (n) => set({ financingLine: { ...f.settings.financingLine, minCAD: n } }), 'financingLine') : null}
        </FormSection>,
        <FormSection key="deposit" title={t('rules.deposit')}>
          <Switch label={t('rules.depositOn')} detail={mark('deposit')} value={!!f.settings.deposit} disabled={ro} onValueChange={(on) => set({ deposit: on ? { amountCAD: 50, overCAD: 150 } : null })} />
          {f.settings.deposit ? (
            <View style={styles.row}>
              <View style={styles.flex}>{money('depositAmount', t('rules.depositAmount'), f.settings.deposit.amountCAD, (n) => set({ deposit: { ...f.settings.deposit!, amountCAD: n } }), 'deposit')}</View>
              <View style={styles.flex}>{money('depositOver', t('rules.depositOver'), f.settings.deposit.overCAD, (n) => set({ deposit: { ...f.settings.deposit!, overCAD: n } }), 'deposit')}</View>
            </View>
          ) : null}
        </FormSection>,
        <FormSection key="approvals" title={t('rules.approvals')}>
          <Switch label={t('rules.secondApprover')} detail={mark('secondApprover') ?? t('rules.secondApproverSub')} value={f.settings.secondApprover.on} disabled={ro} onValueChange={(v) => set({ secondApprover: { ...f.settings.secondApprover, on: v } })} />
        </FormSection>,
        <FormSection key="reminders" title={t('rules.reminders')} open={false}>
          <SegmentedControl
            label={t('rules.reminderSender')}
            options={SENDERS.map((x) => t(`rules.sender.${x}`))}
            value={t(`rules.sender.${f.settings.reminderSender}`)}
            onChange={(v) => !ro && set({ reminderSender: SENDERS.find((x) => t(`rules.sender.${x}`) === v)! })}
          />
          <Text variant="caption" tone="inkMuted">
            {t('rules.reminderOne')}
          </Text>
          {f.settings.reminderSender === 'app' ? (
            <TextField
              label={t('rules.reminderHours')}
              value={raw.reminderHours ?? f.settings.reminderHours.join(', ')}
              helper={mark('reminderHours')}
              onChangeText={(v) => {
                setRaw({ ...raw, reminderHours: v });
                const hours = hoursOf(v);
                if (hours.length) set({ reminderHours: hours });
              }}
              onBlur={() => setRaw(({ reminderHours: _drop, ...rest }) => rest)}
              keyboardType="numbers-and-punctuation"
              disabled={ro}
            />
          ) : null}
          <View style={styles.row}>
            <View style={styles.flex}>
              <TextField label={t('rules.quietFrom')} value={f.settings.quietHours.start} helper={mark('quietHours')} onChangeText={(v) => set({ quietHours: { ...f.settings.quietHours, start: v } })} disabled={ro} />
            </View>
            <View style={styles.flex}>
              <TextField label={t('rules.quietTo')} value={f.settings.quietHours.end} onChangeText={(v) => set({ quietHours: { ...f.settings.quietHours, end: v } })} disabled={ro} />
            </View>
          </View>
        </FormSection>,
        <FormSection key="features" title={t('rules.features')} open={false}>
          <Switch label={t('rules.membership')} detail={mark('features') ?? t('rules.membershipSub')} value={f.features.legacyMembership} disabled={ro} onValueChange={(v) => (s.pin(), setForm({ ...f, features: { ...f.features, legacyMembership: v } }))} />
          <Switch label={t('rules.rating')} detail={mark('ratingLine')} value={f.settings.ratingLine.on} disabled={ro} onValueChange={(v) => set({ ratingLine: { ...f.settings.ratingLine, on: v } })} />
          {int('deletionGraceDays', t('rules.graceDays'), f.settings.deletionGraceDays, 1, 90)}
        </FormSection>,
      ]
    : [];

  return (
    <StaffScreen title={t('stf.rules')} aside={aside} footer={saveButton} headerRight={<EditorHeader state="live" detail={t('stf.ownerOnly')} />}>
      <SettingsBanners problem={s.problem} message={s.message} conflict={s.conflict} notice={s.notice} reload={() => (setForm(null), setRaw({}), s.reload())} />
      {changed.length ? (
        <Banner tone="info" title={t('rules.unsaved', { count: changed.length })}>
          {t('rules.unsavedBody')}
        </Banner>
      ) : null}
      {f?.settings.sample ? (
        <View style={styles.start}>
          <SampleBadge />
        </View>
      ) : null}
      {f ? (
        tablet ? (
          <View style={styles.grid}>
            {sections.map((section, i) => (
              <View key={i} style={styles.half}>
                {section}
              </View>
            ))}
          </View>
        ) : (
          sections
        )
      ) : (
        <Skeleton lines={8} media={false} />
      )}
    </StaffScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: space['3'] },
  start: { alignItems: 'flex-start' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space['4'] },
  half: { flexBasis: '47%', flexGrow: 1 },
});
