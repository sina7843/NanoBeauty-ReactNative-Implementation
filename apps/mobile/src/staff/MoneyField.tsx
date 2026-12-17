import { useState } from 'react';
import { TextField, type TextFieldProps } from '../components';
import { moneyExact } from '../i18n/format';
import { centsOf, typeMoney } from './money';

/** Whether the parent's value is just what this field reported (a parent that can't store "empty" keeps 0). */
export const echoes = (value: number | null | undefined, reported: number | null | undefined) =>
  (value ?? null) === (reported ?? null) || ((reported ?? null) === null && value === 0);

/**
 * Dollars as typed text (ST-13): "25." and "49.9" stay as typed, at most two decimals, and a cleared field stays empty.
 * The number is reported on every change (null when empty); the text follows the value only when it is replaced from
 * outside (Load the latest, a merged server draft). `exact` shows a value from outside as "$50.00" (STF-46 board, F9);
 * typing keeps working on that text (the "$" is dropped as the person edits; no thousands separator to trip on).
 */
export function MoneyField({
  dollars,
  onDollars,
  exact,
  percent,
  ...field
}: {
  dollars: number | null | undefined;
  onDollars: (value: number | null) => void;
  exact?: boolean;
  /** NF-75: a rate shown as "6.00%" (STF-46 "Fee rate"); same typing rules. */
  percent?: boolean;
} & Omit<TextFieldProps, 'value' | 'onChangeText' | 'keyboardType'>) {
  const text = (d: number | null | undefined) =>
    d === null || d === undefined ? '' : percent ? `${d.toFixed(2)}%` : exact ? moneyExact(d).replace(/,/g, '') : String(d);
  const [raw, setRaw] = useState(text(dollars));
  /** The last value seen from the parent or reported to it. */
  const [last, setLast] = useState(dollars);
  if (!echoes(dollars, last)) {
    setLast(dollars);
    setRaw(text(dollars));
  }
  return (
    <TextField
      {...field}
      value={raw}
      keyboardType="decimal-pad"
      onChangeText={(v) => {
        const text = typeMoney(v);
        setRaw(text);
        const c = centsOf(text);
        const value = c === null ? null : c / 100;
        setLast(value);
        onDollars(value);
      }}
      // NF-52 / NF-75: `exact` and `percent` read as money / a rate once the person leaves the field ("450" → "$450.00").
      onBlur={(e) => {
        if (exact || percent) setRaw(text(last));
        field.onBlur?.(e);
      }}
    />
  );
}
