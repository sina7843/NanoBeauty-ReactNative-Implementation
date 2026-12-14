import { themes } from '@nano/design-tokens';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import type { ReactTestInstance } from 'react-test-renderer';
import { AccessibilityInfo, Animated, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Text } from '../theme/Text';
import { ThemeProvider } from '../theme/ThemeProvider';
import { ListGroup, ListRow } from './Card';
import { Screen, TabBar } from './Chrome';
import { Chip } from './Field';
import { HelpLink, Terms } from '../payments/InstrumentView';

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const ui = (node: ReactElement) => (
  <SafeAreaProvider initialMetrics={metrics}>
    <ThemeProvider scheme="light">{node}</ThemeProvider>
  </SafeAreaProvider>
);
const opacityOf = (node: ReactTestInstance) => (StyleSheet.flatten(node.props.style) as { opacity?: number }).opacity;

describe('R5-DS-2/3 plain footer', () => {
  it('stacks the footer buttons 4 apart on the page background', () => {
    render(
      ui(
        <Screen footerVariant="plain" footer={<><Text>Done</Text><Text>Open Messages</Text></>}>
          <Text>body</Text>
        </Screen>,
      ),
    );
    const footer = screen.getByTestId('screen-footer');
    expect(StyleSheet.flatten(footer.props.style).backgroundColor).toBeUndefined();
    const stack = footer.children[0] as unknown as { props: { style: unknown } };
    expect(StyleSheet.flatten(stack.props.style as never)).toMatchObject({ gap: 4 });
  });
});

describe('R5-DS-5 1 px lines', () => {
  it('list dividers and the tab bar top border are 1 px, not hairlines', () => {
    render(
      ui(
        <ListGroup>
          <ListRow title="One" />
          <ListRow title="Two" />
        </ListGroup>,
      ),
    );
    const divided = screen.UNSAFE_getAllByType(View).filter((v) => StyleSheet.flatten(v.props.style)?.borderTopWidth);
    expect(divided.map((v) => StyleSheet.flatten(v.props.style).borderTopWidth)).toEqual([1]);
  });

  const tabs = (index: number) => ({
    state: { index, routes: [{ key: 'h', name: 'home' }, { key: 'v', name: 'visits' }] },
    navigation: { emit: () => ({ defaultPrevented: false }), navigate: jest.fn() },
  });

  it('tab bar: 1 px top border; the selected pill fill is the tint layer', () => {
    render(ui(<TabBar {...(tabs(0) as unknown as Parameters<typeof TabBar>[0])} />));
    expect(StyleSheet.flatten(screen.UNSAFE_getByProps({ accessibilityRole: 'tablist' }).props.style).borderTopWidth).toBe(1);
    const fills = screen.getAllByTestId('state-fill');
    expect(StyleSheet.flatten(fills[0]!.props.style).backgroundColor).toBe(themes.light.surfaceTint);
    expect(fills.map(opacityOf)).toEqual([1, 0]);
  });
});

describe('R5-DS-4 state transitions', () => {
  afterEach(() => jest.restoreAllMocks());

  it('a chip fill fades in over duration-state instead of switching', () => {
    const timing = jest.spyOn(Animated, 'timing');
    const view = render(ui(<Chip selected={false}>Laser</Chip>));
    expect(opacityOf(screen.getByTestId('state-fill'))).toBe(0);
    view.rerender(ui(<Chip selected>Laser</Chip>));
    expect(timing).toHaveBeenLastCalledWith(expect.anything(), expect.objectContaining({ toValue: 1, duration: 180, useNativeDriver: true }));
  });

  it('Reduce Motion: the repo’s 80 ms rule', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    const timing = jest.spyOn(Animated, 'timing');
    const view = render(ui(<Chip selected={false}>Laser</Chip>));
    await act(async () => undefined);
    view.rerender(ui(<Chip selected>Laser</Chip>));
    expect(timing).toHaveBeenLastCalledWith(expect.anything(), expect.objectContaining({ toValue: 1, duration: 80 }));
  });
});

describe('TopBar `large` collapse', () => {
  it('the compact title shows once the large title has scrolled out; screen readers get one header', () => {
    render(
      ui(
        <Screen title="Visits">
          <Text>body</Text>
        </Screen>,
      ),
    );
    expect(screen.getAllByRole('header')).toHaveLength(1);
    const bar = screen.getByTestId('screen-compact-bar', { includeHiddenElements: true });
    expect(bar.props.pointerEvents).toBe('none');
    expect(StyleSheet.flatten(bar.props.style).top).toBe(47);
    const title = screen.getByRole('header', { name: 'Visits' });
    fireEvent(title, 'layout', { nativeEvent: { layout: { x: 0, y: 8, width: 350, height: 44 } } });
    fireEvent.scroll(title, { nativeEvent: { contentOffset: { x: 0, y: 40 } } });
    expect(screen.getByTestId('screen-compact-bar', { includeHiddenElements: true }).props.pointerEvents).toBe('none');
    fireEvent.scroll(title, { nativeEvent: { contentOffset: { x: 0, y: 60 } } });
    expect(screen.getByTestId('screen-compact-bar', { includeHiddenElements: true }).props.pointerEvents).toBe('auto');
    expect(screen.getAllByRole('header')).toHaveLength(1);
  });
});

describe('R5-WAL-1 Wallet text links', () => {
  it('balance help and Package terms are caption 13 semibold in primary', () => {
    render(
      ui(
        <>
          <HelpLink onPress={jest.fn()}>Something’s wrong with this gift card</HelpLink>
          <Terms terms={['Use within 12 months.']} label="Package terms" />
        </>,
      ),
    );
    for (const label of ['Something’s wrong with this gift card', 'Package terms']) {
      expect(StyleSheet.flatten(screen.getByText(label).props.style)).toMatchObject({ fontSize: 13, fontFamily: 'Sora-SemiBold', color: themes.light.primary });
    }
  });
});
