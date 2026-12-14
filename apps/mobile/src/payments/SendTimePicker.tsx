import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { space } from '@nano/design-tokens';
import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { TextField } from '../components';
import { clinicDayTime } from '../i18n/format';

/**
 * WAL-09 "Send on" / WAL-04 "Change send time" (R5-WAL-3): the board's TextField with a calendar-blank icon and the value
 * in clinic time ("Wed 24 Dec, 9:00 am PT"). Pressing it opens the native pickers, set to the clinic's time zone so the
 * time picked is the time shown: iOS an inline date-and-time picker under the field (press again to close), Android the
 * system date dialog then the time dialog.
 */
export function SendTimePicker({ label, value, onChange, zone }: { label: string; value: Date; onChange: (d: Date) => void; zone: string }) {
  const [minimum] = useState(() => new Date(Date.now() + 5 * 60_000));
  const [open, setOpen] = useState(false);
  const pick = () => {
    if (Platform.OS === 'ios') return setOpen((o) => !o);
    DateTimePickerAndroid.open({
      value,
      mode: 'date',
      minimumDate: minimum,
      timeZoneName: zone,
      onChange: (event, date) => {
        if (event.type !== 'set' || !date) return;
        DateTimePickerAndroid.open({
          value: date,
          mode: 'time',
          timeZoneName: zone,
          onChange: (e, time) => {
            if (e.type === 'set' && time) onChange(time);
          },
        });
      },
    });
  };
  return (
    <View style={styles.group}>
      <TextField label={label} icon="calendar-blank" value={clinicDayTime(value.toISOString(), zone)} onPress={pick} expanded={Platform.OS === 'ios' ? open : undefined} />
      {open ? (
        <DateTimePicker
          value={value}
          mode="datetime"
          display="inline"
          minimumDate={minimum}
          timeZoneName={zone}
          accessibilityLabel={label}
          onChange={(_event, d) => d && onChange(d)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: space['2'] },
});
