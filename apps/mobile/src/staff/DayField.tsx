import { TextField } from '../components';
import { t } from '../i18n';

const valid = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T12:00:00Z`));

/**
 * A whole-day date field ("2026-12-24", like WallTimeField without a time): the calendar icon and a helper with the
 * day as people read it ("24 Dec"); a mistyped date says so (STF-31 closures, NG-DS-18).
 */
export function DayField({ label, value, onChange, disabled }: { label: string; value: string; onChange: (v: string) => void; disabled?: boolean }) {
  const ok = valid(value);
  return (
    <TextField
      label={label}
      value={value}
      placeholder="2026-12-24"
      icon="calendar-blank"
      autoCapitalize="none"
      keyboardType="numbers-and-punctuation"
      helper={ok ? new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${value}T12:00:00Z`)) : undefined}
      error={value && !ok ? t('ent.dateInvalid') : undefined}
      disabled={disabled}
      onChangeText={onChange}
    />
  );
}
