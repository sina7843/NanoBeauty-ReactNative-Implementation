import { staffEtransferListSchema, type StaffEtransfer } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Badge, Banner, Button, EmptyState, Icon, ListGroup, SegmentedControl, Skeleton, Text } from '../../../components';
import { FocusPressable, pressFeedback } from '../../../components/press';
import { t } from '../../../i18n';
import { ageLabel, clinicDate, clinicDay, clinicTime, moneyExact } from '../../../i18n/format';
import { useSettings } from '../../../settings/useSettings';
import { useStaffQuery } from '../../../staff/api';
import { StaffScreen } from '../../../staff/StaffScreen';
import { useTheme } from '../../../theme/ThemeProvider';

const VIEWS = ['pending', 'confirmed', 'notreceived'] as const;
type View_ = (typeof VIEWS)[number];

/** One STF-43 row: name, "code · age" (or who confirmed), amount with its badge, chevron. */
function EtransferRow({ row, view, tz, onPress }: { row: StaffEtransfer; view: View_; tz: string; onPress: () => void }) {
  const { colors } = useTheme();
  const name = row.customer.name ?? row.customer.phone;
  const when = row.sentAt ?? row.createdAt;
  // NANO-17: a full payment says so next to its code ("NB-3P9X · Paid in full · 3 h ago").
  const ref = row.plan === 'full' ? `${row.reference} · ${t('et.paidInFull')}` : row.reference;
  const detail =
    view === 'pending'
      ? `${ref} · ${t('et.ago', { since: ageLabel(when) })}`
      : view === 'confirmed' && row.confirmedAt
        ? [ref, row.confirmedBy ? t('et.by', { name: row.confirmedBy }) : null, clinicTime(row.confirmedAt, tz)].filter(Boolean).join(' · ')
        : row.closedByExpiry
          ? `${ref} · ${t('et.notInTime')}`
          : view === 'notreceived' && row.markedAt
            ? // NF-66: who marked it and when ("by Farah · 2:41 pm").
              [ref, row.markedBy ? t('et.by', { name: row.markedBy }) : null, clinicTime(row.markedAt, tz)].filter(Boolean).join(' · ')
            : `${ref} · ${clinicTime(when, tz)}`;
  const badge = view === 'pending' ? (row.overdue ? ['warning', t('et.overdue')] : null) : view === 'confirmed' ? ['success', t('et.confirmed')] : ['danger', t('et.notReceived')];
  return (
    <FocusPressable
      accessibilityRole="button"
      accessibilityLabel={[name, detail, moneyExact(row.amountCAD), badge?.[1]].filter(Boolean).join(', ')}
      onPress={onPress}
      {...pressFeedback(styles.row, { pressedColor: colors.surfacePressed, rippleColor: colors.surfacePressed })}
    >
      <View style={styles.flex}>
        <Text variant="body" strong>
          {name}
        </Text>
        <Text variant="caption" tone="inkMuted">
          {detail}
        </Text>
      </View>
      <View style={styles.end}>
        <Text variant="body" strong style={styles.tabular}>
          {moneyExact(row.amountCAD)}
        </Text>
        {badge ? <Badge tone={badge[0] as 'warning' | 'success' | 'danger'}>{badge[1]!}</Badge> : null}
      </View>
      <Icon name="caret-right" size={20} tone="inkMuted" />
    </FocusPressable>
  );
}

/**
 * `/staff/etransfers` — STF-43 (pending / confirmed / not received / empty). Front desk and Owner
 * (`prepay.etransfer.confirm`); a 403 opens STF-14. Pending is oldest sent first; the server flags "Over 1 day".
 */
export default function Etransfers() {
  const router = useRouter();
  const settings = useSettings().data?.data;
  const tz = settings?.clinic.timezone ?? 'America/Vancouver';
  const expireDays = settings?.settings.prepay?.etransfer.expireDays ?? 1;
  const [view, setView] = useState<View_>('pending');
  const list = useStaffQuery(['etransfers', view], `/v1/staff/etransfers?view=${view}`, staffEtransferListSchema);
  const counts = list.data?.counts;
  const labels = [counts?.pending ? t('et.pendingCount', { count: counts.pending }) : t('et.pending'), t('et.confirmed'), t('et.notReceived')];
  const rows = list.data?.view === view ? list.data.rows : undefined;
  const open = (r: StaffEtransfer) => () => router.push(`/staff/etransfers/${r.reference}` as Href);
  // Confirmed / not received: newest first, grouped by clinic day ("Today", else "Thu 10 Dec").
  const today = clinicDate(new Date().toISOString(), tz);
  const groups: { label: string; rows: StaffEtransfer[] }[] = [];
  for (const r of rows ?? []) {
    const at = (view === 'confirmed' ? r.confirmedAt : view === 'notreceived' ? r.markedAt : null) ?? r.sentAt ?? r.createdAt;
    const label = clinicDate(at, tz) === today ? t('et.today') : clinicDay(at, tz);
    if (groups.at(-1)?.label === label) groups.at(-1)!.rows.push(r);
    else groups.push({ label, rows: [r] });
  }
  return (
    <StaffScreen title={t('stf.etransfers')}>
      <SegmentedControl label={t('stf.etransfers')} options={labels} value={labels[VIEWS.indexOf(view)]!} onChange={(v) => setView(VIEWS[labels.indexOf(v)] ?? 'pending')} />
      {rows ? (
        rows.length === 0 ? (
          view === 'pending' ? (
            <EmptyState icon="tray" title={t('et.emptyTitle')}>
              {t('et.emptyBody')}
            </EmptyState>
          ) : (
            <EmptyState icon="tray" title={t('stf.nothingHere')} />
          )
        ) : view === 'pending' ? (
          <>
            <Banner tone="info">{t('et.info')}</Banner>
            <ListGroup header={t('et.waiting')}>
              {rows.map((r) => (
                <EtransferRow key={r.reference} row={r} view={view} tz={tz} onPress={open(r)} />
              ))}
            </ListGroup>
          </>
        ) : (
          <>
            {groups.map((g) => (
              <ListGroup key={g.label} header={g.label}>
                {g.rows.map((r) => (
                  <EtransferRow key={r.reference} row={r} view={view} tz={tz} onPress={open(r)} />
                ))}
              </ListGroup>
            ))}
            <Text variant="caption" tone="inkMuted">
              {view === 'confirmed' ? t('et.confirmedNote') : t('et.notReceivedNote', { count: expireDays })}
            </Text>
          </>
        )
      ) : list.isError ? (
        <Banner tone="danger" title={t('error.title')} action={<Button variant="secondary" size="sm" onPress={() => list.refetch()}>{t('error.retry')}</Button>}>
          {t('error.body')}
        </Banner>
      ) : (
        <Skeleton lines={5} media={false} />
      )}
    </StaffScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space['2'], minHeight: 56, paddingVertical: 10, paddingLeft: space['4'], paddingRight: space['3'] },
  end: { alignItems: 'flex-end', gap: space['1'] },
  tabular: { fontVariant: ['tabular-nums'] },
});
