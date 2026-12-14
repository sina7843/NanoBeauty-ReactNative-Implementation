import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '../theme/ThemeProvider';
import { WallTimeField } from './WallTimeField';

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
// 20 Oct 2026, 9:00 in Vancouver (PDT): an April–October instant, so the wall time is the same on every Node build.
const START = '2026-10-20T16:00:00.000Z';

describe('WallTimeField (R5-DEV-12, DateTimeRange)', () => {
  let nowSpy: jest.SpyInstance;
  beforeEach(() => {
    nowSpy = jest.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-06-01T17:00:00.000Z'));
  });
  afterEach(() => nowSpy.mockRestore());
  const renderField = (props: Partial<Parameters<typeof WallTimeField>[0]> = {}) => {
    const onChange = jest.fn();
    render(
      <SafeAreaProvider initialMetrics={metrics}>
        <ThemeProvider scheme="light">
          <WallTimeField label="Starts" iso={START} tz="America/Vancouver" onChange={onChange} {...props} />
        </ThemeProvider>
      </SafeAreaProvider>,
    );
    return onChange;
  };

  it('shows the board value in clinic time; iOS opens the inline picker in the clinic zone and writes whole minutes', () => {
    const onChange = renderField();
    const field = screen.getByRole('button', { name: 'Starts, 20 Oct, 9:00' });
    expect(field.props.accessibilityState).toMatchObject({ expanded: false });
    fireEvent.press(field);
    const picker = screen.UNSAFE_getByProps({ display: 'inline' });
    expect(picker.props).toMatchObject({ mode: 'datetime', timeZoneName: 'America/Vancouver' });
    picker.props.onChange({ type: 'set' }, new Date('2026-10-21T17:30:42.500Z'));
    expect(onChange).toHaveBeenLastCalledWith('2026-10-21T17:30:00.000Z');
    fireEvent.press(screen.getByRole('button', { name: 'Done' }));
    expect(screen.UNSAFE_queryAllByProps({ display: 'inline' })).toHaveLength(0);
  });

  it('STF-35 send time reads with the weekday; an optional date can be cleared', () => {
    const onChange = renderField({ weekday: true, clearable: true, label: 'Send at' });
    expect(screen.getByRole('button', { name: 'Send at, Tue 20 Oct, 9:00' })).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Clear date' }));
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  it('Android: the date dialog, then the 24 h time dialog, both in the clinic zone', () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    const open = jest.spyOn(DateTimePickerAndroid, 'open').mockImplementation(() => undefined);
    try {
      const onChange = renderField();
      fireEvent.press(screen.getByRole('button', { name: 'Starts, 20 Oct, 9:00' }));
      expect(open).toHaveBeenCalledWith(expect.objectContaining({ mode: 'date', timeZoneName: 'America/Vancouver' }));
      const day = new Date('2026-10-22T16:00:00.000Z');
      open.mock.calls[0]![0].onChange?.({ type: 'set', nativeEvent: { timestamp: day.getTime(), utcOffset: 0 } }, day);
      expect(open).toHaveBeenLastCalledWith(expect.objectContaining({ mode: 'time', is24Hour: true, timeZoneName: 'America/Vancouver' }));
      open.mock.calls[1]![0].onChange?.({ type: 'set', nativeEvent: { timestamp: day.getTime(), utcOffset: 0 } }, day);
      expect(onChange).toHaveBeenLastCalledWith('2026-10-22T16:00:00.000Z');
    } finally {
      open.mockRestore();
      jest.restoreAllMocks();
    }
  });
});
