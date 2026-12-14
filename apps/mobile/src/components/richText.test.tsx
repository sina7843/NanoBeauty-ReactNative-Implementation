import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { useState, type ReactElement } from 'react';
import { Linking, StyleSheet, TextInput } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '../theme/ThemeProvider';
import { FAQBlock } from './Discovery';
import { parseRich, plainText, RichText, safeHref } from './RichText';
import { SimpleTextEditor } from './StaffKit';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const ui = (node: ReactElement) => (
  <SafeAreaProvider initialMetrics={metrics}>
    <ThemeProvider scheme="light">{node}</ThemeProvider>
  </SafeAreaProvider>
);

describe('R5-DEV-5 markup parser', () => {
  it('reads **bold** and [label](url); plain text is one span', () => {
    expect(parseRich('No markup here.')).toEqual([{ text: 'No markup here.' }]);
    expect(parseRich('Avoid **retinol** for 3 days. See [aftercare](/support) or [Health Canada](https://canada.ca/x).')).toEqual([
      { text: 'Avoid ' },
      { text: 'retinol', bold: true },
      { text: ' for 3 days. See ' },
      { text: 'aftercare', href: '/support' },
      { text: ' or ' },
      { text: 'Health Canada', href: 'https://canada.ca/x' },
      { text: '.' },
    ]);
    expect(parseRich('**see [this](/a)**')).toEqual([{ text: 'see ', bold: true }, { text: 'this', href: '/a', bold: true }]);
  });

  it('only https and in-app paths become links; anything else is the label as plain text', () => {
    for (const bad of ['javascript:alert(1)', 'http://x.com', '//evil.com', 'tel:123', 'mailto:a@b.c', 'https://']) expect(safeHref(bad)).toBeUndefined();
    expect(parseRich('[tap](javascript:alert(1))')[0]).toEqual({ text: 'tap' });
    expect(plainText('**Bold** and [a link](http://x.com) and [ok](/home)')).toBe('Bold and a link and ok');
    // Unclosed markers stay as typed (nothing to hide).
    expect(plainText('2 ** 3 and [not a link]')).toBe('2 ** 3 and [not a link]');
  });
});

describe('R5-DEV-5 RichText', () => {
  it('bold is Sora SemiBold, links are role link and open in-app routes or https; no markers show', () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
    render(ui(<RichText variant="body">{'Use **SPF 30**, see [aftercare](/support) and [the guide](https://example.com/g).'}</RichText>));
    expect(screen.getByText('Use SPF 30, see aftercare and the guide.')).toBeTruthy();
    expect(screen.queryByText(/\*\*|\]\(/)).toBeNull();
    expect(StyleSheet.flatten(screen.getByText('SPF 30').props.style)).toMatchObject({ fontFamily: 'Sora-SemiBold' });
    fireEvent.press(screen.getByRole('link', { name: 'aftercare' }));
    expect(router.push).toHaveBeenCalledWith('/support');
    fireEvent.press(screen.getByRole('link', { name: 'the guide' }));
    expect(open).toHaveBeenCalledWith('https://example.com/g');
    open.mockRestore();
  });

  it('FAQBlock answers render the markup (TRT-05)', () => {
    render(ui(<FAQBlock items={[{ q: 'Does it hurt?', a: 'Mostly **warmth**.' }]} defaultOpen={0} />));
    expect(screen.getByText('Mostly warmth.')).toBeTruthy();
  });
});

describe('R5-DEV-5 SimpleTextEditor toolbar (DS: Bold, Bulleted list, Add link)', () => {
  function Harness({ initial }: { initial: string }) {
    const [v, setV] = useState(initial);
    return <SimpleTextEditor label="Body" value={v} onChangeText={setV} max={280} />;
  }
  const select = (start: number, end: number) => fireEvent(screen.getByLabelText('Body'), 'selectionChange', { nativeEvent: { selection: { start, end } } });

  it('shows the three buttons in the Formatting toolbar', () => {
    render(ui(<Harness initial="" />));
    expect(screen.getByLabelText('Formatting').props.accessibilityRole).toBe('toolbar');
    for (const name of ['Bold', 'Bulleted list', 'Add link']) expect(screen.getByRole('button', { name })).toBeTruthy();
  });

  it('Bold wraps the selection; Add link wraps it and selects "https://" for the address', () => {
    render(ui(<Harness initial="Book now today" />));
    select(5, 8);
    fireEvent.press(screen.getByRole('button', { name: 'Bold' }));
    expect(screen.getByLabelText('Body').props.value).toBe('Book **now** today');
    expect(screen.UNSAFE_getByType(TextInput).props.selection).toEqual({ start: 7, end: 10 });
    select(0, 4);
    fireEvent.press(screen.getByRole('button', { name: 'Add link' }));
    expect(screen.getByLabelText('Body').props.value).toBe('[Book](https://) **now** today');
    expect(screen.UNSAFE_getByType(TextInput).props.selection).toEqual({ start: 7, end: 15 });
  });
});
