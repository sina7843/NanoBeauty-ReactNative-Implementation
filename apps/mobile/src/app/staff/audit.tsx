import { auditEntrySchema } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { z } from 'zod';
import { Banner, Button, Card, Chip, Dialog, EmptyState, Skeleton, TextField } from '../../components';
import { t } from '../../i18n';
import { savedAtLabel } from '../../i18n/format';
import { useSettings } from '../../settings/useSettings';
import { ActionSheet, type SheetAction } from '../../staff/ActionSheet';
import { useStaffQuery } from '../../staff/api';
import { AuditEntry } from '../../staff/Governance';
import { fieldLabel, fieldValue } from '../../staff/readable';
import { StaffScreen } from '../../staff/StaffScreen';

const SPANS = [1, 7, 30, 90];
/** Reasons the server writes for itself; only a person's own reason is shown ("Reason: “End date must match the terms”"). */
const SYSTEM_REASONS = new Set(['published', 'draft saved', 'created', 'archived', 'restored', 'deleted draft', 'approved', 'submitted', 'home layout', 'home layout draft']);
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

type Picker = 'period' | 'person' | 'item' | null;

/**
 * `/staff/audit` — STF-12. Read only: entries can't be edited or deleted (DB trigger). R5-DEV-15: the board's three
 * chips — the period (opens the period choice), Person (the people in this period) and Item (item text). Entries are
 * real, so the "Sample entries" badge never shows.
 */
export default function Audit() {
  const tz = useSettings().data?.data.clinic.timezone ?? 'America/Vancouver';
  const [days, setDays] = useState(7);
  const [person, setPerson] = useState('');
  const [item, setItem] = useState('');
  const [open, setOpen] = useState<Picker>(null);
  const [itemDraft, setItemDraft] = useState('');
  const params = new URLSearchParams({ days: String(days), ...(person ? { person } : {}), ...(item ? { item } : {}) });
  const q = useStaffQuery(['audit', days, person, item], `/v1/staff/audit?${params.toString()}`, z.array(auditEntrySchema));
  // Person choices: everyone with an entry in this period (the same query as the unfiltered list, so it's shared).
  const all = useStaffQuery(['audit', days, '', ''], `/v1/staff/audit?days=${days}`, z.array(auditEntrySchema));
  const people = [...new Set((all.data ?? []).map((e) => e.actor))].sort();
  const short = (v: string | null) => (v === null ? '—' : v.length > 60 ? `${v.slice(0, 57)}…` : v);
  const spanLabel = (d: number) => (d === 1 ? t('audit.day') : t('audit.days', { days: d }));
  const sheet: SheetAction[] =
    open === 'period'
      ? SPANS.map((d) => ({ label: spanLabel(d), icon: d === days ? 'check' : undefined, onPress: () => setDays(d) }))
      : open === 'person'
        ? [{ label: t('audit.anyone'), icon: person ? undefined : 'check', onPress: () => setPerson('') }, ...people.map((p): SheetAction => ({ label: p, icon: p === person ? 'check' : undefined, onPress: () => setPerson(p) }))]
        : [];
  return (
    <StaffScreen title={t('audit.title')}>
      <View style={styles.chips}>
        <Chip selected onPress={() => setOpen('period')}>
          {spanLabel(days)}
        </Chip>
        <Chip selected={!!person} onPress={() => setOpen('person')}>
          {person || t('audit.person')}
        </Chip>
        <Chip
          selected={!!item}
          onPress={() => {
            setItemDraft(item);
            setOpen('item');
          }}
        >
          {item || t('audit.item')}
        </Chip>
      </View>
      <ActionSheet title={open === 'period' ? t('audit.period') : open === 'person' ? t('audit.person') : null} actions={sheet} onClose={() => setOpen(null)} />
      <Dialog
        visible={open === 'item'}
        title={t('audit.item')}
        confirmLabel={t('audit.apply')}
        cancelLabel={t('common.cancel')}
        onConfirm={() => {
          setItem(itemDraft.trim());
          setOpen(null);
        }}
        onCancel={() => setOpen(null)}
      >
        <TextField label={t('audit.item')} value={itemDraft} onChangeText={setItemDraft} autoCapitalize="none" autoFocus maxLength={80} />
      </Dialog>
      {q.data ? (
        q.data.length ? (
          <Card>
            {q.data.map((e, i) => (
              <AuditEntry
                key={e.id}
                actor={e.actor}
                action={e.action}
                item={e.item}
                itemName={e.itemName}
                field={e.field && e.field !== 'state' ? fieldLabel(e.field) : null}
                from={e.field && e.field !== 'state' ? short(fieldValue(e.field, e.oldValue, tz)) : undefined}
                to={e.field && e.field !== 'state' ? short(fieldValue(e.field, e.newValue, tz)) : undefined}
                reason={e.reason && !SYSTEM_REASONS.has(e.reason) ? e.reason : null}
                time={capitalize(savedAtLabel(e.at, tz))}
                last={i === q.data!.length - 1}
              />
            ))}
          </Card>
        ) : (
          <EmptyState icon="clock-counter-clockwise" title={t('audit.empty')} />
        )
      ) : q.isError ? (
        <Banner tone="danger" title={t('error.title')} action={<Button variant="secondary" size="sm" onPress={() => q.refetch()}>{t('error.retry')}</Button>}>
          {t('error.body')}
        </Banner>
      ) : (
        <Skeleton lines={5} media={false} />
      )}
    </StaffScreen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space['2'] },
});
