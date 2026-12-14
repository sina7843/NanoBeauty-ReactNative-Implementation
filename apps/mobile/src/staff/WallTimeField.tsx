import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { space } from '@nano/design-tokens';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Button, TextField } from '../components';
import { t } from '../i18n';
import { wallLabel } from './dates';

/** Picked times are whole minutes. */
const toMinute = (d: Date) => new Date(Math.floor(d.getTime() / 60_000) * 60_000).toISOString();

/**
 * A clinic-time date and time field (DateTimeRange start / end, STF-35 send time; R5-DEV-12): the board's value
 * ("20 Oct, 9:00", clinic time) in a field that opens the native picker set to the clinic's time zone
 * (`timeZoneName`), so what is picked is clinic time whatever zone the phone is in. iOS: an inline picker under the
 * field (press the field again or Done to close); Android: the system date dialog, then the time dialog (24 h).
 */
export function WallTimeField({
  label,
  iso,
  tz,
  disabled,
  error,
  weekday,
  clearable,
  onChange,
  onValidity,
}: {
  label: string;
  iso: string | null;
  tz: string;
  disabled?: boolean;
  /** A rule the date breaks (e.g. "Ends before it starts"). */
  error?: string;
  /** STF-35 "Tue 20 Oct, 10:00". */
  weekday?: boolean;
  /** An optional date (promo code start / end) can be cleared back to none. */
  clearable?: boolean;
  onChange: (iso: string | null) => void;
  /** A picked date is always a real date; kept so callers that block Save on a bad date keep working. */
  onValidity?: (valid: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => onValidity?.(true), []); // eslint-disable-line react-hooks/exhaustive-deps
  // An empty field starts the picker at the next whole hour.
  const [fallback] = useState(() => new Date(Math.ceil(Date.now() / 3_600_000) * 3_600_000));
  const value = iso ? new Date(iso) : fallback;
  const pick = () => {
    if (Platform.OS === 'ios') return setOpen((o) => !o);
    DateTimePickerAndroid.open({
      value,
      mode: 'date',
      timeZoneName: tz,
      onChange: (event, date) => {
        if (event.type !== 'set' || !date) return;
        DateTimePickerAndroid.open({
          value: date,
          mode: 'time',
          is24Hour: true,
          timeZoneName: tz,
          onChange: (e, time) => {
            if (e.type === 'set' && time) onChange(toMinute(time));
          },
        });
      },
    });
  };
  return (
    <View style={styles.group}>
      <TextField
        label={label}
        icon="calendar-blank"
        value={iso ? wallLabel(iso, tz, { weekday }) : ''}
        placeholder={t('ent.pickDate')}
        error={error}
        disabled={disabled}
        onPress={pick}
        expanded={Platform.OS === 'ios' ? open : undefined}
      />
      {open && !disabled ? <DateTimePicker value={value} mode="datetime" display="inline" timeZoneName={tz} accessibilityLabel={label} onChange={(_event, d) => d && onChange(toMinute(d))} /> : null}
      {(open || (clearable && iso)) && !disabled ? (
        <View style={styles.row}>
          {clearable && iso ? (
            <Button variant="tertiary" size="sm" onPress={() => (onChange(null), setOpen(false))}>
              {t('ent.clearDate')}
            </Button>
          ) : null}
          {open ? (
            <Button variant="secondary" size="sm" onPress={() => setOpen(false)}>
              {t('ent.pickerDone')}
            </Button>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: space['2'] },
  row: { flexDirection: 'row', justifyContent: 'flex-end', gap: space['2'] },
});
