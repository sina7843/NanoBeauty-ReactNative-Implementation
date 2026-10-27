import { bookedCountSchema, type Features, type Settings } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { useState, type ReactNode } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { Badge, Banner, Button, Card, FormSection, SegmentedControl, SettingRow, Sheet, Skeleton, Switch, Text, TextField } from '../../../components';
import { money as moneyText } from '../../../i18n/format';
import { ActionSheet } from '../../../staff/ActionSheet';
import { t } from '../../../i18n';
import { EditorHeader } from '../../../staff/EntityEditScreen';
import { centsOf, typeMoney } from '../../../staff/money';
import { useStaffQuery } from '../../../staff/api';
import { SettingsBanners } from '../../../staff/SettingsChrome';
import { StaffScreen, useTwoColumns } from '../../../staff/StaffScreen';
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
  const out: string[] = SAVED.filter((k) => k !== 'paymentMethods' && JSON.stringify(live.settings[k]) !== JSON.stringify(form.settings[k]));
  // R4-SEL-8: each payment method counts (and is marked) on its own.
  for (const [m, on] of Object.entries(form.settings.paymentMethods ?? {})) if (live.settings.paymentMethods?.[m as keyof Settings['paymentMethods']] !== on) out.push(`paymentMethods.${m}`);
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
  const twoCol = useTwoColumns();
  const [form, setForm] = useState<{ settings: Settings; features: Features } | null>(null);
  const live = s.settings ? { settings: s.settings.settings, features: s.settings.features } : null;
  const f = form ?? live;
  const ro = s.readOnly;
  const [picking, setPicking] = useState<'late' | 'lateChange' | 'deposit' | null>(null);
  // Text while typing (ST-1, ST-13): money keeps "25." and "49.9"; the reminder list keeps commas and spaces. Parsed on save.
  const [raw, setRaw] = useState<Record<string, string>>({});
  const changed = form && live ? changedKeys(live, form) : [];
  const booked = useStaffQuery(['booked-count'], '/v1/staff/settings/rules/booked-count', bookedCountSchema, changed.length > 0);
  const mark = (key: string) => (changed.includes(key) ? t('rules.changed') : undefined);
  const set = (patch: Partial<Settings>) => {
    s.pin();
    if (f) setForm({ ...f, settings: { ...f.settings, ...patch } });
  };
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
  const saveButton = f ? (
    <Button
      fullWidth
      loading={s.busy}
      disabled={ro || !changed.length}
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

  const isChanged = (k: string) => changed.includes(k);
  const outcomeLabel = f ? (f.settings.lateCancelOutcome === f.settings.noShowOutcome ? t(`rules.outcome.${f.settings.lateCancelOutcome}`) : `${t(`rules.outcome.${f.settings.lateCancelOutcome}`)} / ${t(`rules.outcome.${f.settings.noShowOutcome}`)}`) : '';
  const financing = f ? (
    <SettingRow
      label={t(twoCol ? 'rules.financingTab' : 'rules.financing')}
      detail={t(twoCol ? 'rules.financingDetailTab' : 'rules.financingDetail', { min: moneyText(f.settings.financingLine.minCAD) })}
      checked={f.settings.financingLine.on}
      changed={isChanged('financingLine')}
      disabled={ro}
      onToggle={(v) => set({ financingLine: { ...f.settings.financingLine, on: v } })}
    />
  ) : null;

  // STF-32 / TAB-05 sections as on the boards, each rule a SettingRow (N-DS-9).
  const booking = f ? (
    <FormSection key="booking" title={t('rules.booking')}>
      {/* In-app booking is gated (D-QA-15): the mode is shown, not changed here. */}
      <SettingRow kind="value" label={t('rules.mode')} detail={t(twoCol ? 'rules.modeDetailTab' : 'rules.modeDetail')} value={t('rules.handoffShort')} />
      <SettingRow kind="stepper" label={t('rules.freeHours')} detail={t('rules.freeHoursDetail')} value={f.settings.freeChangeHours} unit="h" min={0} max={168} changed={isChanged('freeChangeHours')} disabled={ro} onStep={(n) => set({ freeChangeHours: n })} />
      <SettingRow kind="stepper" label={t('rules.holdMinutes')} detail={t('rules.holdDetail')} value={f.settings.slotHoldMinutes} unit="min" min={1} max={120} changed={isChanged('slotHoldMinutes')} disabled={ro} onStep={(n) => set({ slotHoldMinutes: n })} />
      <SettingRow kind="value" label={t('rules.lateCancelNoShow')} value={outcomeLabel} changed={isChanged('lateCancelOutcome') || isChanged('noShowOutcome')} disabled={ro} onPress={() => setPicking('late')} />
    </FormSection>
  ) : null;
  const deposit = f ? (
    <FormSection key="deposit" title={t('rules.deposit')}>
      <SettingRow
        kind="value"
        label={t('rules.deposit')}
        detail={f.settings.deposit ? t('rules.depositDetail', { amount: moneyText(f.settings.deposit.amountCAD), over: moneyText(f.settings.deposit.overCAD) }) : undefined}
        value={f.settings.deposit ? t('rules.on') : t('rules.off')}
        changed={isChanged('deposit')}
        disabled={ro}
        onPress={() => setPicking('deposit')}
      />
      {twoCol ? financing : null}
    </FormSection>
  ) : null;
  const payments = f ? (
    <FormSection key="payments" title={t('rules.payments')}>
      {METHODS.map(([key, label]) =>
        key === 'card' ? (
          // D-QA-04: card payments are always on; the row is locked.
          <SettingRow key={key} label={t('rules.card')} checked locked={t('rules.alwaysOn')} />
        ) : (
          <SettingRow
            key={key}
            label={label}
            checked={f.settings.paymentMethods[key]}
            changed={!!live && live.settings.paymentMethods[key] !== f.settings.paymentMethods[key]}
            disabled={ro}
            onToggle={(v) => set({ paymentMethods: { ...f.settings.paymentMethods, [key]: v } })}
          />
        ),
      )}
      {twoCol ? null : financing}
      {!twoCol && f.settings.financingLine.on ? money('financingMin', t('rules.financingMin'), f.settings.financingLine.minCAD, (n) => set({ financingLine: { ...f.settings.financingLine, minCAD: n } }), 'financingLine') : null}
    </FormSection>
  ) : null;
  const approvals = f ? (
    <FormSection key="approvals" title={t('rules.approvals')}>
      <SettingRow
        label={t('rules.secondApprover')}
        detail={t(twoCol ? 'rules.secondApproverTab' : 'rules.secondApproverSub')}
        checked={f.settings.secondApprover.on}
        changed={isChanged('secondApprover')}
        disabled={ro}
        onToggle={(v) => set({ secondApprover: { ...f.settings.secondApprover, on: v } })}
      />
    </FormSection>
  ) : null;
  // Real server settings the boards don't draw: kept, collapsed, after Approvals (deviations "STF-32/TAB-05 extra sections").
  const extras: ReactNode[] = f
    ? [
        <FormSection key="more" title={t('rules.moreBooking')} open={false}>
          <SettingRow kind="value" label={t('rules.lateChange')} value={t(`rules.outcome.${f.settings.lateChangeOutcome}`)} changed={isChanged('lateChangeOutcome')} disabled={ro} onPress={() => setPicking('lateChange')} />
          <SettingRow kind="stepper" label={t('rules.holdWarning')} value={f.settings.slotHoldWarningMinutes} unit="min" min={0} max={119} changed={isChanged('slotHoldWarningMinutes')} disabled={ro} onStep={(n) => set({ slotHoldWarningMinutes: n })} />
          {money('consultation', t('rules.consultation'), f.settings.consultation.priceCAD, (n) => set({ consultation: { ...f.settings.consultation, priceCAD: n } }), 'consultation')}
          <SettingRow label={t('rules.consultationCredited')} checked={f.settings.consultation.credited} changed={isChanged('consultation')} disabled={ro} onToggle={(v) => set({ consultation: { ...f.settings.consultation, credited: v } })} />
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
          <SettingRow label={t('rules.membership')} detail={t('rules.membershipSub')} checked={f.features.legacyMembership} changed={isChanged('features')} disabled={ro} onToggle={(v) => (s.pin(), setForm({ ...f, features: { ...f.features, legacyMembership: v } }))} />
          <SettingRow label={t('rules.rating')} checked={f.settings.ratingLine.on} changed={isChanged('ratingLine')} disabled={ro} onToggle={(v) => set({ ratingLine: { ...f.settings.ratingLine, on: v } })} />
          <SettingRow kind="stepper" label={t('rules.graceDays')} value={f.settings.deletionGraceDays} unit="days" min={1} max={90} changed={isChanged('deletionGraceDays')} disabled={ro} onStep={(n) => set({ deletionGraceDays: n })} />
        </FormSection>,
      ]
    : [];
  const pickOutcome = (keys: ('lateCancelOutcome' | 'noShowOutcome' | 'lateChangeOutcome')[]) =>
    OUTCOMES.map((o) => ({ label: t(`rules.outcome.${o}`), onPress: () => (set(Object.fromEntries(keys.map((k) => [k, o])) as Partial<Settings>), setPicking(null)) }));

  return (
    <StaffScreen title={t('stf.rules')} aside={aside} footer={saveButton} headerRight={<EditorHeader state="live" detail={t('stf.ownerOnly')} />}>
      <SettingsBanners problem={s.problem} message={s.message} conflict={s.conflict} notice={s.notice} reload={() => (setForm(null), setRaw({}), s.reload())} />
      {changed.length ? (
        <Banner tone="info" title={t('rules.unsaved', { count: changed.length })}>
          {(booked.data?.count ?? 0) > 1 ? t('rules.unsavedBodyCount', { count: booked.data!.count }) : t('rules.unsavedBody')}
        </Banner>
      ) : null}
      {f?.settings.sample ? (
        <View style={styles.start}>
          <Badge tone="sample">{t('rules.sampleBadge')}</Badge>
        </View>
      ) : null}
      {f ? (
        <>
          {/* TAB-05: Booking + Payment methods on the left, Deposit + Approvals on the right. */}
          {twoCol ? (
            <View style={styles.cols}>
              <View style={styles.colsCell}>
                {booking}
                {payments}
              </View>
              <View style={styles.colsCell}>
                {deposit}
                {approvals}
              </View>
            </View>
          ) : (
            <>
              {booking}
              {deposit}
              {payments}
              {approvals}
            </>
          )}
          {extras}
        </>
      ) : (
        <Skeleton lines={8} media={false} />
      )}
      <ActionSheet
        title={picking === 'late' ? t('rules.lateCancelNoShow') : picking === 'lateChange' ? t('rules.lateChange') : null}
        actions={pickOutcome(picking === 'lateChange' ? ['lateChangeOutcome'] : ['lateCancelOutcome', 'noShowOutcome'])}
        onClose={() => setPicking(null)}
      />
      <Modal visible={picking === 'deposit'} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setPicking(null)}>
        {f ? (
          <Sheet
            title={t('rules.deposit')}
            onClose={() => setPicking(null)}
            actions={
              <Button fullWidth onPress={() => setPicking(null)}>
                {t('rules.done')}
              </Button>
            }
          >
            <Switch label={t('rules.depositOn')} value={!!f.settings.deposit} disabled={ro} onValueChange={(on) => set({ deposit: on ? { amountCAD: 50, overCAD: 150 } : null })} />
            {f.settings.deposit ? money('depositAmount', t('rules.depositAmount'), f.settings.deposit.amountCAD, (n) => set({ deposit: { ...f.settings.deposit!, amountCAD: n } }), 'deposit') : null}
            {f.settings.deposit ? money('depositOver', t('rules.depositOver'), f.settings.deposit.overCAD, (n) => set({ deposit: { ...f.settings.deposit!, overCAD: n } }), 'deposit') : null}
          </Sheet>
        ) : null}
      </Modal>
    </StaffScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: space['3'] },
  start: { alignItems: 'flex-start' },
  cols: { flexDirection: 'row', gap: space['4'], alignItems: 'flex-start' },
  colsCell: { flex: 1, gap: space['4'] },
});
