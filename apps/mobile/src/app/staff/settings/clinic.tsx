import { closureCheckSchema, type ClosureCheck, type SettingsBootstrap } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { router, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { useAuth } from '../../../auth/AuthProvider';
import { Banner, Button, DateTimeRange, FormSection, ListGroup, ListRow, Sheet, Skeleton, Switch, TextField } from '../../../components';
import { timeZoneLabel } from '../../../i18n/format';
import { DayField } from '../../../staff/DayField';
import { closureRanges, expandRange, groupWeekly } from '../../../staff/readable';
import { EditorHeader } from '../../../staff/EntityEditScreen';
import { t } from '../../../i18n';
import { SettingsBanners } from '../../../staff/SettingsChrome';
import { StaffScreen } from '../../../staff/StaffScreen';
import { useSettingsSave } from '../../../staff/useSettingsSave';
import { useIsOnline } from '../../../lib/network';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
type Hours = NonNullable<SettingsBootstrap['settings']['clinicHours']>;
type Range = { start: string; end: string };
type Form = { legalName: string; gstNumber: string; address: string; phone: string; textLine: string; parking: string; replyTime: string; hours: Hours | null; closures: Range[] };

const toForm = (s: SettingsBootstrap): Form => ({
  legalName: s.clinic.legalName ?? '',
  gstNumber: s.clinic.gstNumber ?? '',
  address: s.clinic.address,
  phone: s.clinic.phone ?? '',
  textLine: s.clinic.textLine ?? '',
  parking: s.clinic.parking ?? '',
  replyTime: s.clinic.supportReplyTime ?? '',
  hours: s.settings.clinicHours,
  closures: closureRanges(s.settings.clinicHours?.closures ?? []),
});

/**
 * `/staff/settings/clinic` — STF-31: Address and contact (with the Text line, N-SEL-11), Hours, Holiday closures.
 * Changes show in the app right away; a new closed day doesn't cancel bookings — the overlap is a warning (NG-ST-24 c).
 * The header shows it is live and opens the customer contact page (N-SEL-2).
 */
export default function ClinicInfo() {
  const s = useSettingsSave('/v1/staff/settings/clinic');
  const { session } = useAuth();
  const online = useIsOnline();
  const [editingDays, setEditingDays] = useState<number[] | null>(null);
  const [check, setCheck] = useState<{ key: string; data: ClosureCheck } | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const f = form ?? (s.settings ? toForm(s.settings) : null);
  const set = (patch: Partial<Form>) => {
    s.pin();
    if (f) setForm({ ...f, ...patch });
  };
  const ro = online === false;
  const setDay = (day: number, on: boolean) => {
    if (!f?.hours) return;
    const weekly = on ? [...f.hours.weekly.filter((w) => w.day !== day), { day, opens: '10:00', closes: '18:00' }].sort((a, b) => a.day - b.day) : f.hours.weekly.filter((w) => w.day !== day);
    set({ hours: { ...f.hours, weekly } });
  };
  const setTime = (day: number, patch: { opens?: string; closes?: string }) => f?.hours && set({ hours: { ...f.hours, weekly: f.hours.weekly.map((w) => (w.day === day ? { ...w, ...patch } : w)) } });
  const tz = s.settings?.clinic.timezone ?? 'America/Vancouver';
  const saved = s.settings?.settings.clinicHours?.closures ?? [];
  const dates = (f?.closures ?? []).flatMap(expandRange);
  const fresh = dates.filter((d) => !saved.includes(d));
  const freshKey = fresh.join(',');
  // NG-ST-24 c: the booked visits on NEW closure days, worked out while editing (400 ms after the last change).
  useEffect(() => {
    if (!freshKey) return;
    const timer = setTimeout(() => {
      session
        .authed(`/v1/staff/settings/clinic/closure-check?dates=${freshKey}`)
        .then((r) => setCheck({ key: freshKey, data: closureCheckSchema.parse(r.body) }))
        .catch(() => setCheck(null));
    }, 400);
    return () => clearTimeout(timer);
  }, [freshKey, session]);
  // Only the answer for the closures as they are now counts.
  const overlap = freshKey && check?.key === freshKey ? check.data : null;
  const setRange = (i: number, patch: Partial<Range>) => f && set({ closures: f.closures.map((r, j) => (j === i ? { ...r, ...patch } : r)) });
  const rangeOverlap = (r: Range) => (overlap ? overlap.days.filter((d) => expandRange(r).includes(d)).length : 0);
  const sample = !!s.settings?.settings.sample;

  return (
    <StaffScreen
      title={t('stf.clinicInfo')}
      headerRight={<EditorHeader state="live" detail={t('stf.ownerOnly')} preview="/support/contact" />}
      footer={
        f ? (
          <Button
            fullWidth
            loading={s.busy}
            disabled={ro}
            onPress={async () => {
              const closures = [...new Set(f.closures.flatMap(expandRange))].sort();
              const ok = await s.save({
                legalName: f.legalName.trim() || null,
                gstNumber: f.gstNumber.trim() || null,
                address: f.address.trim(),
                phone: f.phone.trim() || null,
                textLine: f.textLine.trim() || null,
                parking: f.parking.trim() || null,
                supportReplyTime: f.replyTime.trim() || null,
                clinicHours: f.hours ? { ...f.hours, closures } : null,
              });
              if (ok) setForm(null);
            }}
          >
            {t('stf.save')}
          </Button>
        ) : undefined
      }
    >
      <SettingsBanners problem={ro ? 'offline' : s.problem} message={s.message} conflict={s.conflict} notice={s.notice} warning={s.warning} reload={() => (setForm(null), s.reload())} />
      {f ? (
        <>
          <FormSection title={t('clinic.contactSection')}>
            <TextField label={t('clinic.address')} value={f.address} onChangeText={(v) => set({ address: v })} maxLength={200} disabled={ro} />
            <View style={styles.row}>
              <View style={styles.flex}>
                <TextField label={t('clinic.phone')} value={f.phone} onChangeText={(v) => set({ phone: v })} keyboardType="phone-pad" disabled={ro} optional />
              </View>
              <View style={styles.flex}>
                <TextField label={t('clinic.textLine')} value={f.textLine} onChangeText={(v) => set({ textLine: v })} keyboardType="phone-pad" disabled={ro} optional helper={t('clinic.textLineHelp')} />
              </View>
            </View>
            <TextField label={t('clinic.parking')} value={f.parking} onChangeText={(v) => set({ parking: v })} multiline maxLength={300} disabled={ro} optional />
            <TextField label={t('clinic.replyTime')} value={f.replyTime} onChangeText={(v) => set({ replyTime: v })} maxLength={60} disabled={ro} optional />
            {/* D-QA-80: printed on receipts (PAY-09, email); empty = the clinic name. */}
            <TextField label={t('clinic.legalName')} value={f.legalName} onChangeText={(v) => set({ legalName: v })} maxLength={120} disabled={ro} optional helper={t('clinic.legalNameHelp')} />
            <TextField label={t('clinic.gstNumber')} value={f.gstNumber} onChangeText={(v) => set({ gstNumber: v })} maxLength={32} disabled={ro} optional />
          </FormSection>
          {/* STF-31 FormSection "Hours": the week as grouped rows; tapping one edits those days (NG-DS-18). */}
          <FormSection title={t('clinic.hours')}>
            {f.hours ? (
              <ListGroup header={t(sample ? 'clinic.weeklySample' : 'clinic.weekly')}>
                {groupWeekly(f.hours.weekly).map((g) => (
                  <ListRow key={g.title} title={g.title} value={g.value ?? t('clinic.closed')} disabled={ro} onPress={() => setEditingDays(g.days)} />
                ))}
              </ListGroup>
            ) : (
              <>
                <Banner tone="info" title={t('clinic.hoursUnknown')} />
                <Button variant="secondary" disabled={ro} onPress={() => set({ hours: { weekly: [1, 2, 3, 4, 5, 6].map((day) => ({ day, opens: '10:00', closes: '18:00' })), closures: [] } })}>
                  {t('clinic.setHours')}
                </Button>
              </>
            )}
          </FormSection>
          {f.hours ? (
            // STF-31 "Holiday closures": one DateTimeRange per run of closed days; booked visits warn before saving.
            <FormSection title={t('clinic.closuresSection')}>
              {f.closures.map((r, i) => (
                <View key={i} style={styles.day}>
                  <DateTimeRange label={t('clinic.closedLabel')} tz={timeZoneLabel(tz)} warning={rangeOverlap(r) && overlap ? t('clinic.overlapCount', { count: overlap.count }) : null}>
                    <DayField label={t('clinic.closedFrom')} value={r.start} disabled={ro} onChange={(v) => setRange(i, { start: v })} />
                    <DayField label={t('clinic.closedTo')} value={r.end} disabled={ro} onChange={(v) => setRange(i, { end: v })} />
                  </DateTimeRange>
                  <Button variant="tertiary" size="sm" disabled={ro} onPress={() => set({ closures: f.closures.filter((_, j) => j !== i) })}>
                    {t('clinic.removeClosure')}
                  </Button>
                </View>
              ))}
              <Button variant="tertiary" icon="plus" disabled={ro} onPress={() => set({ closures: [...f.closures, { start: '', end: '' }] })}>
                {t('clinic.addClosure')}
              </Button>
              {overlap?.count && overlap.label ? (
                <Banner
                  tone="warning"
                  title={t('rules.overlapTitle')}
                  action={
                    <Button variant="secondary" size="sm" onPress={() => router.push(`/staff/today?date=${overlap.days[0]}` as Href)}>
                      {t('clinic.seeVisits', { count: overlap.count })}
                    </Button>
                  }
                >
                  {overlap.label}
                </Banner>
              ) : null}
            </FormSection>
          ) : null}
          <Modal visible={editingDays !== null} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setEditingDays(null)}>
            <Sheet
              title={t('clinic.hours')}
              onClose={() => setEditingDays(null)}
              actions={
                <Button fullWidth onPress={() => setEditingDays(null)}>
                  {t('rules.done')}
                </Button>
              }
            >
              {(editingDays ?? []).map((day) => {
                const w = f.hours?.weekly.find((x) => x.day === day);
                return (
                  <View key={day} style={styles.day}>
                    <Switch label={DAYS[day]!} detail={w ? undefined : t('clinic.closed')} value={!!w} disabled={ro} onValueChange={(on) => setDay(day, on)} />
                    {w ? (
                      <View style={styles.row}>
                        <View style={styles.flex}>
                          <TextField label={t('clinic.opens')} value={w.opens} onChangeText={(v) => setTime(day, { opens: v })} disabled={ro} />
                        </View>
                        <View style={styles.flex}>
                          <TextField label={t('clinic.closes')} value={w.closes} onChangeText={(v) => setTime(day, { closes: v })} disabled={ro} />
                        </View>
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </Sheet>
          </Modal>
        </>
      ) : (
        <Skeleton lines={6} media={false} />
      )}
    </StaffScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: space['3'] },
  day: { gap: space['2'] },
});
