import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '../theme/ThemeProvider';

import { IntField, parseInt10 } from './IntField';

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };

function Harness({ onValue }: { onValue: (v: number | null, ok: boolean) => void }) {
  const [v, setV] = useState<number | null>(3);
  return (
    <IntField
      label="Sessions"
      value={v}
      min={1}
      onValue={(n, ok) => {
        if (ok) setV(n);
        onValue(n, ok);
      }}
    />
  );
}

describe('IntField (NG-ST-other a)', () => {
  it('parses whole numbers only', () => {
    expect(parseInt10('12')).toBe(12);
    expect(parseInt10(' ')).toBeNull();
    expect(parseInt10('1.5')).toBeUndefined();
  });

  it('keeps what is typed and shows an error instead of snapping', () => {
    const onValue = jest.fn();
    render(
      <SafeAreaProvider initialMetrics={metrics}>
        <ThemeProvider>
          <Harness onValue={onValue} />
        </ThemeProvider>
      </SafeAreaProvider>,
    );
    const field = screen.getByLabelText('Sessions');
    fireEvent.changeText(field, '0');
    expect(screen.getByDisplayValue('0')).toBeTruthy();
    expect(onValue).toHaveBeenLastCalledWith(0, false);
    fireEvent.changeText(field, '1.5');
    expect(screen.getByDisplayValue('1.5')).toBeTruthy();
    expect(screen.getByText('Enter a whole number')).toBeTruthy();
    fireEvent.changeText(field, '4');
    expect(onValue).toHaveBeenLastCalledWith(4, true);
  });
});
