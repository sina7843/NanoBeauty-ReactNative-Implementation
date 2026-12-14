import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { space } from '@nano/design-tokens';
import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Button, TextField } from '../components';
import { t } from '../i18n';

const valid = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T12:00:00Z`));
/** A plain day is held at noon UTC and picked in UTC, so the phone's zone can never move it to another day. */
const noon = (v: string) => new Date(`${v}T12:00:00Z`);
const dayOf = (d: Date) => d.toISOString().slice(0, 10);

/**
 * A whole-day date field (STF-31 closures, DateTimeRange without a time; R5-DEV-12): the board's value ("24 Dec") in
 * a field that opens the native date picker. iOS: inline under the field (Done closes it); Android: the system dialog.
 */
export function DayField({ label, value, onChange, disabled }: { label: string; value: string; onChange: (v: string) => void; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const ok = valid(value);
  const [fallback] = useState(() => dayOf(new Date(Date.now())));
  const current = noon(ok ? value : fallback);
  const pick = () => {
    if (Platform.OS === 'ios') return setOpen((o) => !o);
    DateTimePickerAndroid.open({ value: current, mode: 'date', timeZoneName: 'UTC', onChange: (e, d) => e.type === 'set' && d && onChange(dayOf(d)) });
  };
  return (
    <View style={styles.group}>
      <TextField
        label={label}
        icon="calendar-blank"
        value={ok ? new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(noon(value)) : ''}
        placeholder={t('ent.pickDay')}
        disabled={disabled}
        onPress={pick}
        expanded={Platform.OS === 'ios' ? open : undefined}
      />
      {open && !disabled ? (
        <>
          <DateTimePicker value={current} mode="date" display="inline" timeZoneName="UTC" accessibilityLabel={label} onChange={(_e, d) => d && onChange(dayOf(d))} />
          <View style={styles.row}>
            <Button variant="secondary" size="sm" onPress={() => setOpen(false)}>
              {t('ent.pickerDone')}
            </Button>
          </View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: space['2'] },
  row: { flexDirection: 'row', justifyContent: 'flex-end' },
});
