import { useState } from 'react';
import { TextField, type TextFieldProps } from '../components';
import { t } from '../i18n';

/** "3" → 3, "" → null, anything that isn't a whole number → undefined (the field shows its error). */
export function parseInt10(text: string): number | null | undefined {
  const v = text.trim();
  if (v === '') return null;
  return /^\d+$/.test(v) ? Number(v) : undefined;
}

/**
 * A whole-number field that keeps what is typed (NG-ST-other a): "0" stays "0", "1.5" shows "Enter a whole number"
 * instead of snapping back. `onValue(n, valid)` reports the number (null when empty) and whether it can be saved;
 * `required` makes an empty field invalid too. The text follows the value only when it is replaced from outside.
 */
export function IntField({
  value,
  onValue,
  required,
  min,
  max,
  error,
  ...field
}: {
  value: number | null | undefined;
  onValue: (value: number | null, valid: boolean) => void;
  required?: boolean;
  min?: number;
  max?: number;
} & Omit<TextFieldProps, 'value' | 'onChangeText' | 'keyboardType'>) {
  const [raw, setRaw] = useState(value === null || value === undefined ? '' : String(value));
  const [last, setLast] = useState<number | null | undefined>(value);
  if ((value ?? null) !== (last ?? null)) {
    setLast(value);
    setRaw(value === null || value === undefined ? '' : String(value));
  }
  const n = parseInt10(raw);
  const own =
    n === undefined
      ? t('stf.wholeNumber')
      : n === null
        ? required
          ? t('stf.required')
          : undefined
        : (min !== undefined && n < min) || (max !== undefined && n > max)
          ? t('stf.between', { min: min ?? 0, max: max ?? n })
          : undefined;
  return (
    <TextField
      {...field}
      value={raw}
      keyboardType="number-pad"
      error={own ?? error}
      onChangeText={(text) => {
        setRaw(text);
        const next = parseInt10(text);
        const ok = next !== undefined && !(next === null && required) && !(next !== null && ((min !== undefined && next < min) || (max !== undefined && next > max)));
        if (next !== undefined) setLast(next);
        onValue(next ?? null, ok);
      }}
    />
  );
}
