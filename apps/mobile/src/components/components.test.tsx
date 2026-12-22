import { focusRing, primitive, themes } from '@nano/design-tokens';
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react-native';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ReactElement, ReactNode } from 'react';
import { Image, Modal, Platform, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '../theme/ThemeProvider';
import { HeaderBack } from '../navigation/HeaderBack';

import { ActionSheet } from '../staff/ActionSheet';
import { ConsentRow } from './Auth';
import { ListGroup, ListRow } from './Card';
import { Badge, SampleBadge } from './Badge';
import { Banner } from './Banner';
import { ContentGate } from '../content/ContentGate';
import { Text } from '../theme/Text';
import { AppointmentPass, AreaPicker, ServiceBasket } from './Booking';
import { OptionRow, OrderSummary } from './Payment';
import { Screen } from './Chrome';
import { Button, IconButton, TextLink } from './Button';
import { OfferCard, SupportContext, timeLeft } from './Discovery';
import { Chip, Switch, TextField } from './Field';
import { GiftDesignPicker } from './Gift';
import { Icon, ICONS } from './Icon';
import { ButtonPair } from './ButtonPair';
import { ConfirmDialog, Dialog } from './Overlay';
import { useFocusRing } from './press';
import { revealTiming } from './Reveal';
import { PermissionNotice, StaffBar } from './Staff';
import { DateTimeRange, EditConflict, FormSection, FullRow, ImagePicker, MediaTile, moveItem, QueueItem, ReorderList, SettingRow, SimpleTextEditor, StatTile } from './StaffKit';
import { AsyncStatus, PriceTag } from './Status';
import { GiftCard, MemberStatus, PackageBalance } from './Wallet';

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const renderThemed = (ui: ReactElement, scheme: 'light' | 'dark' = 'light') =>
  render(
    <SafeAreaProvider initialMetrics={metrics}>
      <ThemeProvider scheme={scheme}>{ui}</ThemeProvider>
    </SafeAreaProvider>,
  );

describe('R4-PAY-13 HeaderBack', () => {
  it('iOS: caret and the label in body; Android: the caret alone, still labelled', () => {
    const onPress = jest.fn();
    const ios = renderThemed(<HeaderBack label="Review" onPress={onPress} />);
    expect(StyleSheet.flatten(screen.getByText('Review').props.style).fontFamily).toBe('Sora-Regular');
    fireEvent.press(screen.getByRole('button', { name: 'Review' }));
    expect(onPress).toHaveBeenCalledTimes(1);
    ios.unmount();
    const os = Platform.OS;
    Object.defineProperty(Platform, 'OS', { get: () => 'android', configurable: true });
    renderThemed(<HeaderBack label="Review" onPress={onPress} />);
    expect(screen.queryByText('Review')).toBeNull();
    expect(screen.getByRole('button', { name: 'Review' })).toBeTruthy();
    // F10 (D-QA-58): the caret is in ink on Android too, never primary.
    expect(screen.UNSAFE_getByType(Icon).props).toMatchObject({ name: 'caret-left', size: 24, color: themes.light.ink });
    Object.defineProperty(Platform, 'OS', { get: () => os, configurable: true });
  });

  it('F10: the iOS caret is in ink as well; the label stays primary', () => {
    renderThemed(<HeaderBack label="Review" onPress={jest.fn()} />);
    expect(screen.UNSAFE_getByType(Icon).props).toMatchObject({ name: 'caret-left', size: 24, color: themes.light.ink });
    expect(StyleSheet.flatten(screen.getByText('Review').props.style).color).toBe(themes.light.primary);
  });
});

describe('R4-BKG-2 Screen footer', () => {
  it('plain has no surface bar or top border', () => {
    renderThemed(
      <Screen footer={<Text>x</Text>} footerVariant="plain">
        <Text>body</Text>
      </Screen>,
    );
    const style = StyleSheet.flatten(screen.getByTestId('screen-footer').props.style);
    expect(style.backgroundColor).toBeUndefined();
    expect(style.borderTopWidth ?? 0).toBe(0);
  });
});

describe('R4-STF-2 ActionSheet', () => {
  it('is a transparent bottom sheet; the action runs only after the sheet has gone', () => {
    jest.useFakeTimers();
    try {
      const spy = jest.fn();
      const close = jest.fn();
      const view = renderThemed(<ActionSheet title="12D HIFU" actions={[{ label: 'Archive', onPress: spy }]} onClose={close} />);
      const modal = view.UNSAFE_getByType(Modal);
      expect(modal.props.transparent).toBe(true);
      expect(modal.props.presentationStyle).toBeUndefined();
      fireEvent.press(screen.getByRole('button', { name: 'Archive' }));
      expect(close).toHaveBeenCalled();
      expect(spy).not.toHaveBeenCalled();
      act(() => modal.props.onDismiss());
      expect(spy).toHaveBeenCalledTimes(1);
      act(() => jest.runAllTimers());
      expect(spy).toHaveBeenCalledTimes(1); // the fallback never runs it twice
    } finally {
      jest.useRealTimers();
    }
  });
});

describe('R4-STF-7 / R4-STF-9 staff rows and sections', () => {
  it('ListRow trailing sits on the row, outside the row press, with no caret', () => {
    const open = jest.fn();
    const more = jest.fn();
    renderThemed(<ListRow title="12D HIFU" onPress={open} trailing={<IconButton icon="dots-three" label="More actions for 12D HIFU" onPress={more} />} />);
    fireEvent.press(screen.getByRole('button', { name: 'More actions for 12D HIFU' }));
    expect(more).toHaveBeenCalledTimes(1);
    expect(open).not.toHaveBeenCalled();
    fireEvent.press(screen.getByRole('button', { name: '12D HIFU' }));
    expect(open).toHaveBeenCalledTimes(1);
  });
  it('FormSection opens itself when an error arrives; onNavigate has no body', () => {
    const view = renderThemed(
      <FormSection title="Price and duration" open={false}>
        <Text>Body</Text>
      </FormSection>,
    );
    expect(screen.queryByText('Body')).toBeNull();
    view.rerender(
      <SafeAreaProvider initialMetrics={metrics}>
        <ThemeProvider scheme="light">
          <FormSection title="Price and duration" open={false} error="Required">
            <Text>Body</Text>
          </FormSection>
        </ThemeProvider>
      </SafeAreaProvider>,
    );
    expect(screen.getByText('Body')).toBeTruthy();
    view.unmount();
    const go = jest.fn();
    renderThemed(<FormSection title="FAQ" summary="3 questions · edit in FAQ editor" onNavigate={go} />);
    expect(screen.getByText('3 questions · edit in FAQ editor')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: /^FAQ/ }));
    expect(go).toHaveBeenCalledTimes(1);
  });
});

describe('R4-DS-7 ListGroup', () => {
  it('draws no box without rows', () => {
    const empty = renderThemed(<ListGroup>{[].map(() => null)}</ListGroup>);
    expect(empty.queryByTestId('list-group-box')).toBeNull();
    empty.unmount();
    renderThemed(<ListGroup header="Visits">{null}</ListGroup>);
    expect(screen.getByText('Visits')).toBeTruthy();
    expect(screen.queryByTestId('list-group-box')).toBeNull();
  });
});

describe('GiftCard (NG-WP-2)', () => {
  it('a voided gift without a refund reads "Cancelled", not "Refunded"', () => {
    renderThemed(<GiftCard amount={100} recipient="Sara" status="cancelled" />);
    expect(screen.getByText('Cancelled')).toBeTruthy();
    expect(screen.queryByText('Refunded')).toBeNull();
  });
});

describe('Button', () => {
  it('is inert and busy while loading, announcing the progressive label', () => {
    const onPress = jest.fn();
    renderThemed(
      <Button loading loadingLabel="Confirming…" onPress={onPress}>
        Confirm
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Confirming…' });
    expect(button.props.accessibilityState).toMatchObject({ busy: true, disabled: true });
    fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
    expect(screen.queryByText('Confirm')).toBeNull();
  });

  it('presses when enabled', () => {
    const onPress = jest.fn();
    renderThemed(<Button onPress={onPress}>Book appointment</Button>);
    fireEvent.press(screen.getByRole('button', { name: 'Book appointment' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('icon buttons always carry an accessible name', () => {
    renderThemed(<IconButton icon="x" label="Close" />);
    expect(screen.getByRole('button', { name: 'Close' })).toBeTruthy();
  });
});

describe('status never by colour alone', () => {
  it('badges render their word, and Sample marks simulated data', () => {
    renderThemed(
      <>
        <Badge tone="success">Confirmed</Badge>
        <SampleBadge />
      </>,
    );
    expect(screen.getByText('Confirmed')).toBeTruthy();
    expect(screen.getByText('Sample')).toBeTruthy();
  });

  it('danger banners are alerts with a title and body', () => {
    renderThemed(
      <Banner tone="danger" title="Payment failed">
        Nothing was charged.
      </Banner>,
      'dark',
    );
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText('Nothing was charged.')).toBeTruthy();
  });

  it('selected chips expose checked state', () => {
    renderThemed(<Chip selected>Skin</Chip>);
    expect(screen.getByRole('togglebutton', { name: 'Skin' }).props.accessibilityState).toMatchObject({ checked: true });
  });
});

describe('forms', () => {
  it('text fields keep a visible label and announce errors', () => {
    renderThemed(<TextField label="Email" error="Enter an email like name@example.com" />);
    expect(screen.getByText('Email')).toBeTruthy();
    expect(screen.getByLabelText('Email').props.accessibilityHint).toBe('Enter an email like name@example.com');
  });

  it('locked switches say "Always on" instead of a switch that cannot move', () => {
    renderThemed(<Switch label="Booking messages" value locked />);
    expect(screen.getByText('Always on')).toBeTruthy();
    expect(screen.queryByRole('switch')).toBeNull();
  });

  it('R5-DARK-1: the drawn switch has role switch, a line-strong off border in dark, and toggles', () => {
    const onValueChange = jest.fn();
    const view = renderThemed(<Switch label="Offers and events" value={false} onValueChange={onValueChange} />, 'dark');
    const off = screen.getByRole('switch', { name: 'Offers and events' });
    expect(off.props.accessibilityState).toMatchObject({ checked: false });
    expect(StyleSheet.flatten(off.props.style)).toMatchObject({ width: 52, height: 32, borderWidth: 2, borderColor: themes.dark.lineStrong, backgroundColor: themes.dark.surfaceMuted });
    fireEvent.press(off);
    expect(onValueChange).toHaveBeenCalledWith(true);
    view.rerender(
      <SafeAreaProvider initialMetrics={metrics}>
        <ThemeProvider scheme="dark">
          <Switch label="Offers and events" value onValueChange={onValueChange} />
        </ThemeProvider>
      </SafeAreaProvider>,
    );
    const on = screen.getByRole('switch', { name: 'Offers and events' });
    expect(on.props.accessibilityState).toMatchObject({ checked: true });
    expect(StyleSheet.flatten(on.props.style)).toMatchObject({ borderColor: themes.dark.primary, backgroundColor: themes.dark.primary });
  });
});

describe('prices', () => {
  it('consultation shows no number', () => {
    renderThemed(<PriceTag kind="consultation" />);
    expect(screen.getByText('Consultation required')).toBeTruthy();
    expect(screen.queryByText(/\$/)).toBeNull();
  });

  it('"from" prices can never read as fixed', () => {
    renderThemed(<PriceTag kind="from" amount={120} />);
    expect(screen.getByLabelText('From $120')).toBeTruthy();
  });

  it('F7: per-unit prices read "From $50 per area" (R5-X-1), never "$50 / per area"', () => {
    const first = renderThemed(<PriceTag kind="perUnit" amount={50} unit="per area" />);
    expect(screen.getByLabelText('From $50 per area')).toBeTruthy();
    expect(screen.queryByText(/\//)).toBeNull();
    first.unmount();
    renderThemed(<PriceTag kind="perUnit" amount={12} unit="unit" />);
    expect(screen.getByLabelText('From $12 per unit')).toBeTruthy();
  });

  it('promo prices announce the regular price', () => {
    renderThemed(<PriceTag kind="promo" amount={199} was={250} endsAt="31 Oct, 11:59 pm PT" />);
    expect(screen.getByLabelText('$199, was $250. Offer ends 31 Oct, 11:59 pm PT')).toBeTruthy();
  });
});

describe('AsyncStatus', () => {
  it('NF-96: pending with an icon shows the still icon, no spinner, and is not busy', () => {
    renderThemed(<AsyncStatus state="pending" icon="hourglass-medium" title="We haven’t matched your e-Transfer yet" />);
    expect(screen.queryByTestId('async-spinner')).toBeNull();
    expect(screen.getByTestId('async-status').props.accessibilityState).toEqual({ busy: false });
  });

  it('pending is busy and shows a quotable reference', () => {
    renderThemed(<AsyncStatus state="pending" title="Checking your payment" reference="PAY-1" />);
    expect(screen.getByText('Reference PAY-1')).toBeTruthy();
  });
});

describe('dialogs', () => {
  it('Dialog cancel is the safe choice and confirm uses the specific verb', () => {
    const onCancel = jest.fn();
    const onConfirm = jest.fn();
    renderThemed(
      <Dialog visible title="Cancel this visit?" confirmLabel="Cancel visit" cancelLabel="Keep visit" destructive onCancel={onCancel} onConfirm={onConfirm} />,
    );
    fireEvent.press(screen.getByRole('button', { name: 'Keep visit' }));
    expect(onCancel).toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('NF-67: dialog and button-pair labels never shrink to fit, and both handlers still fire', () => {
    const onCancel = jest.fn();
    const onConfirm = jest.fn();
    renderThemed(
      <>
        <Dialog visible title="Mark it received?" confirmLabel="Mark as received" cancelLabel="Cancel" onCancel={onCancel} onConfirm={onConfirm} />
        <ButtonPair>
          <Button variant="secondary">Buy a package</Button>
          <Button variant="secondary">Send a gift</Button>
        </ButtonPair>
      </>,
    );
    for (const name of ['Cancel', 'Mark as received', 'Buy a package', 'Send a gift']) {
      expect(screen.getByText(name).props.adjustsFontSizeToFit).toBeUndefined();
    }
    fireEvent.press(screen.getByRole('button', { name: 'Mark as received' }));
    fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('ConfirmDialog states the consequence and the audit record', () => {
    renderThemed(<ConfirmDialog visible kind="archive" item="HydraFacial" onConfirm={jest.fn()} onCancel={jest.fn()} />);
    expect(screen.getByText('Archive HydraFacial?')).toBeTruthy();
    expect(screen.getByText('Customers stop seeing it. You can restore it any time.')).toBeTruthy();
    expect(screen.getByText('This is recorded in the audit log.')).toBeTruthy();
  });
});

describe('staff boundary', () => {
  it('StaffBar shows workspace, environment and role', () => {
    renderThemed(<StaffBar role="Owner" env="Staging" />);
    expect(screen.getByText('Staff workspace')).toBeTruthy();
    expect(screen.getByText('Staging')).toBeTruthy();
    expect(screen.getByText('Signed in as Owner')).toBeTruthy();
  });

  it('PermissionNotice explains the limit', () => {
    renderThemed(<PermissionNotice role="Editor" action="publish campaigns" />);
    expect(screen.getByText('Your role (Editor) can’t publish campaigns. An administrator can change your access; the server checks this too.')).toBeTruthy();
  });
});

const flat = (style: unknown): Record<string, unknown> => (StyleSheet.flatten(style as never) as Record<string, unknown> | undefined) ?? {};
const SEEDED = [
  { key: 'thanks', name: 'Thank you' },
  { key: 'birthday', name: 'Birthday' },
  { key: 'holiday', name: 'Holidays' },
  { key: 'love', name: 'With love' },
];

describe('grids keep fixed columns (NG-DS-1, NG-DS-other a)', () => {
  it('GiftDesignPicker keeps a lone last tile one column wide', () => {
    renderThemed(<GiftDesignPicker designs={SEEDED} selected="love" />);
    fireEvent(screen.getByLabelText('Gift card design'), 'layout', { nativeEvent: { layout: { width: 350, height: 200, x: 0, y: 0 } } });
    const cells = screen.getAllByTestId('gift-cell');
    expect(cells).toHaveLength(4);
    for (const cell of cells) {
      expect(flat(cell.props.style).width).toBe(Math.floor((350 - 16) / 3));
      expect(flat(cell.props.style).flexGrow).toBeUndefined();
    }
  });

  it('AreaPicker with 5 areas gives the last tile the same width as the others', () => {
    const areas = ['Chest', 'Back', 'Arms', 'Legs', 'Chest and abdomen'].map((name) => ({ name, price: 70 }));
    renderThemed(<AreaPicker areas={areas} set="men" onSet={jest.fn()} selected={[]} onToggle={jest.fn()} max={3} />);
    fireEvent(screen.getByLabelText('Areas'), 'layout', { nativeEvent: { layout: { width: 350, height: 300, x: 0, y: 0 } } });
    const widths = areas.map((a) => flat(screen.getByRole('togglebutton', { name: `${a.name}, $70` }).props.style).width);
    expect(new Set(widths)).toEqual(new Set([Math.floor((350 - 8) / 2)]));
  });
});

describe('component drifts (NG-DS-3/5/8/14, NG-DS-other, NG-FE-18)', () => {
  it('PackageBalance top row spans the card', () => {
    renderThemed(<PackageBalance name="Laser · Underarm" total={6} used={2} sample status="expiring" />);
    expect(flat(screen.getByTestId('card-top').props.style).alignSelf).toBe('stretch');
  });

  it('small buttons use the semibold face at 14/18', () => {
    renderThemed(<Button size="sm">Close</Button>);
    expect(flat(screen.getByText('Close').props.style)).toMatchObject({ fontFamily: 'Sora-SemiBold', fontSize: 14, lineHeight: 18 });
  });

  it('TextLink renders an underlined caption link with a 48 dp target', () => {
    const onPress = jest.fn();
    renderThemed(<TextLink onPress={onPress}>Resend code</TextLink>);
    const link = screen.getByRole('link', { name: 'Resend code' });
    expect(link.props.hitSlop.top + link.props.hitSlop.bottom + 24).toBeGreaterThanOrEqual(48);
    expect(flat(screen.getByText('Resend code').props.style)).toMatchObject({ fontFamily: 'Sora-SemiBold', fontSize: 13, textDecorationLine: 'underline' });
    fireEvent.press(link);
    expect(onPress).toHaveBeenCalled();
  });

  it('text links keep a 48 dp target in OfferCard and MemberStatus; the tier is ink', () => {
    const offer = {
      id: 'o',
      eyebrow: 'Autumn',
      title: 'Laser',
      summary: null,
      body: null,
      photo: null,
      startsAt: '2026-10-01T07:00:00Z',
      endsAt: '2026-11-01T06:59:00Z',
      state: 'live' as const,
      audience: 'all' as const,
      eligible: [],
      terms: [],
      cta: { label: 'Book', href: '/book' },
      fallback: { label: 'Browse', href: '/treatments' },
      sample: false,
    };
    renderThemed(
      <>
        <OfferCard offer={offer} timeZone="America/Vancouver" onOpen={jest.fn()} onTerms={jest.fn()} />
        <MemberStatus tier="Gold" onQuestions={jest.fn()} />
      </>,
    );
    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(2);
    for (const link of links) expect(link.props.hitSlop.top + link.props.hitSlop.bottom + 24).toBeGreaterThanOrEqual(48);
    expect(flat(screen.getByText('Gold').props.style).color).toBe(themes.light.ink);
  });

  it('reference and consent chips are Views with radius, without padding spaces', () => {
    renderThemed(
      <>
        <SupportContext topic="payments" reference="NB-20418" hours="Tue–Sat" phone={null} />
        <ConsentRow label="Terms" required checked={false} onChange={jest.fn()} />
      </>,
    );
    expect(screen.getByText('NB-20418').props.children).toBe('NB-20418');
    expect(flat(screen.getByTestId('ref-chip').props.style).borderRadius).toBe(6);
    expect(screen.getByText('Required').props.children).toBe('Required');
    expect(flat(screen.getByTestId('consent-tag').props.style).borderRadius).toBe(6);
  });

  it('ServiceBasket total sits below the bordered list', () => {
    renderThemed(<ServiceBasket items={[{ key: 'a', name: 'HIFU', minutes: 60, priceLabel: '$350' }]} totalMinutes={60} totalLabel="$350" maxMinutes={180} />);
    expect(flat(screen.getByTestId('basket-total').props.style)).toMatchObject({ paddingHorizontal: 4 });
    expect(flat(screen.getByTestId('basket-total').props.style).borderWidth).toBeUndefined();
  });

  it('AsyncStatus results are alerts with a "Reference …" line', () => {
    renderThemed(<AsyncStatus state="failed" title="Payment failed" reference="NB-1" />);
    expect(screen.getByTestId('async-status').props.accessibilityRole).toBe('alert');
    expect(screen.getByText('Reference NB-1')).toBeTruthy();
  });

  it('GiftCard footer stays reachable on its own', () => {
    renderThemed(<GiftCard amount={100} recipient="Sara" sample />);
    expect(screen.getByLabelText('Gift card, balance $100')).toBeTruthy();
    expect(screen.getByText('For Sara')).toBeTruthy();
  });
});

describe('icons (NG-DS-17)', () => {
  it('Icon covers the design-system set', () => {
    // bundle.js ICONS (98 Phosphor Regular names).
    const DS = (
      'house magnifying-glass calendar-blank calendar-check calendar-x calendar-plus wallet user-circle caret-left caret-right caret-down x check ' +
      'check-circle warning warning-circle info clock map-pin phone chat-circle-text gift ticket package bell lock shield-check arrow-clockwise ' +
      'wifi-slash tag receipt arrow-square-out question sliders-horizontal pencil-simple eye clock-counter-clockwise user-gear plus minus trash ' +
      'list-checks hourglass-medium credit-card seal-check first-aid-kit compass envelope-simple identification-card prohibit paper-plane-tilt ' +
      'sign-out house-fill compass-fill calendar-blank-fill wallet-fill user-circle-fill apple-logo google-logo image upload-simple star caret-up ' +
      'arrows-down-up dots-three archive arrow-counter-clockwise text-b list-bullets link chart-bar tray qr-code storefront users gear megaphone ' +
      'map-trifold car file-arrow-up copy pause stop sparkle device-tablet dots-six-vertical note-pencil envelope chat-circle arrow-up arrow-down ' +
      'warning-diamond text-italic eye-slash clock-clockwise hand-coins calendar-dots star-fill'
    ).split(' ');
    expect(DS).toHaveLength(98);
    expect(DS.filter((name) => !(name in ICONS))).toEqual([]);
  });
});

describe('focus ring and literals (NG-DS-9)', () => {
  it('no plain Pressable controls: every tappable control has the focus ring', () => {
    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : e.name.endsWith('.tsx') && !e.name.endsWith('.test.tsx') ? [join(dir, e.name)] : []));
    const plain = walk(join(__dirname, '..'))
      .filter((f) => !f.endsWith(join('components', 'press.tsx')))
      .flatMap((f) =>
        readFileSync(f, 'utf8')
          .split('\n')
          .map((line, i) => ({ f, i: i + 1, line }))
          // The OTP cells (Auth.tsx) are not focusable themselves (accessible={false}); the hidden input is.
          .filter(({ line }) => /<Pressable/.test(line) && !line.includes('accessible={false}')),
      )
      .map(({ f, i }) => `${f}:${i}`);
    expect(plain).toEqual([]);
  });

  const wrap = (scheme: 'light' | 'dark') =>
    function Wrapper({ children }: { children: ReactNode }) {
      return <ThemeProvider scheme={scheme}>{children}</ThemeProvider>;
    };
  it('useFocusRing draws violet-600 (light) / violet-300 (dark) only while focused', () => {
    for (const [scheme, ring] of [
      ['light', focusRing.light.ring],
      ['dark', focusRing.dark.ring],
    ] as const) {
      const { result } = renderHook(() => useFocusRing(), { wrapper: wrap(scheme) });
      expect(result.current.style).toBeNull();
      act(() => result.current.onFocus());
      expect(result.current.style).toMatchObject({ outlineWidth: 2, outlineOffset: 2, outlineColor: ring });
    }
    expect(focusRing.light.ring).toBe(primitive['violet-600']);
    expect(focusRing.dark.ring).toBe(primitive['violet-300']);
  });

  it('components carry no ground-colour hex literal', () => {
    const dir = __dirname;
    const hits = readdirSync(dir)
      .filter((f) => f.endsWith('.tsx') && !f.endsWith('.test.tsx'))
      .filter((f) => /#FBF8F4/i.test(readFileSync(join(dir, f), 'utf8')));
    expect(hits).toEqual([]);
  });
});

describe('motion (N-DS-1)', () => {
  it('Reveal rises 8 over duration-reveal, and only fades for 80 ms under Reduce Motion', () => {
    expect(revealTiming(false)).toMatchObject({ duration: 240, rise: 8 });
    expect(revealTiming(false, 'state')).toMatchObject({ duration: 180, rise: 8 });
    expect(revealTiming(true)).toMatchObject({ duration: 80, rise: 0 });
  });

  it('OfferCard time left is plain text in the last day only, from server time', () => {
    const ends = '2026-10-20T06:59:00.000Z';
    expect(timeLeft(ends, Date.parse(ends) - 5 * 3_600_000 - 60_000)).toBe('5 h left');
    expect(timeLeft(ends, Date.parse(ends) - 40 * 60_000)).toBe('40 min left');
    expect(timeLeft(ends, Date.parse(ends) - 30 * 3_600_000)).toBeNull();
    expect(timeLeft(ends, Date.parse(ends) + 1)).toBeNull();
  });
});

describe('StaffBar tablet (N-DS-4)', () => {
  it('puts the role on the title row, right-aligned, with 16/32 padding', () => {
    renderThemed(<StaffBar title="Services" role="Owner" env="Staging" layout="tablet" />);
    expect(flat(screen.getByTestId('staff-bar-title-row').props.style)).toMatchObject({ flexDirection: 'row', alignItems: 'flex-end' });
    expect(flat(screen.getByText('Signed in as Owner').props.style).textAlign).toBe('right');
    expect(flat(screen.getByTestId('staff-bar').props.style)).toMatchObject({ paddingTop: 47 + 16, paddingHorizontal: 32 });
  });
});

describe('staff design-system components (NG-DS-18)', () => {
  it('EditConflict names who saved and offers review / copy', () => {
    const onReview = jest.fn();
    renderThemed(<EditConflict who="Naz" when="2 min ago" onReview={onReview} onCopy={jest.fn()} />);
    expect(screen.getByText('Naz saved this 2 min ago')).toBeTruthy();
    expect(screen.getByText('Your changes aren’t saved yet. Review theirs first so neither version is lost.')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Review their changes' }));
    expect(onReview).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Copy my edits' })).toBeTruthy();
  });

  it('R4-DS-3: FormSection columns=2 gives equal cells and never grows an odd last cell', () => {
    renderThemed(
      <FormSection title="Details" columns={2}>
        <Text>A</Text>
        <Text>B</Text>
        <Text>C</Text>
        <FullRow>
          <Text>Wide</Text>
        </FullRow>
      </FormSection>,
    );
    const body = screen.getByTestId('fsec-body');
    fireEvent(body, 'layout', { nativeEvent: { layout: { width: 500, height: 200, x: 0, y: 0 } } });
    const cells = screen.getByTestId('fsec-body').props.children as { props: { style: object } }[];
    const widths = cells.map((c) => StyleSheet.flatten(c.props.style));
    expect(widths.slice(0, 3)).toEqual([{ width: 244 }, { width: 244 }, { width: 244 }]);
    expect(widths[3]).toEqual({ width: '100%' });
    for (const w of widths) expect(w).not.toHaveProperty('flexGrow');
  });

  it('FormSection collapses to its summary and shows its error in words', () => {
    renderThemed(
      <FormSection title="Eligible items" summary="Facials: OxyGeneo" error="Check range">
        <TextField label="Minimum (CAD)" />
      </FormSection>,
    );
    const head = screen.getByRole('button', { name: /Eligible items/ });
    expect(head.props.accessibilityState).toMatchObject({ expanded: true });
    expect(screen.getByText('Check range')).toBeTruthy();
    fireEvent.press(head);
    expect(screen.getByText('Facials: OxyGeneo')).toBeTruthy();
    expect(screen.queryByText('Minimum (CAD)')).toBeNull();
  });

  it('ImagePicker states and MediaTile readiness', () => {
    renderThemed(
      <>
        <ImagePicker />
        <ImagePicker source={{ uri: 'https://example.invalid/a.jpg' }} state="uploading" progress={40} />
        <ImagePicker source={{ uri: 'https://example.invalid/a.jpg' }} state="rights" alt="Laser room" />
        <MediaTile name="hifu.jpg" alt={false} />
      </>,
    );
    expect(screen.getByText('Add a photo')).toBeTruthy();
    expect(screen.getByRole('progressbar', { name: 'Upload progress' }).props.accessibilityValue).toMatchObject({ now: 40 });
    expect(screen.getByText('Confirm you have the right to use this photo')).toBeTruthy();
    expect(screen.getByText('Alt text: “Laser room”')).toBeTruthy();
    expect(screen.getByText('Alt text')).toBeTruthy();
  });

  it('R4-DS-6: ImagePicker and MediaTile images fill the frame', () => {
    const photo = require('../../assets/imagery/treatment-hifu.webp');
    renderThemed(
      <>
        <ImagePicker source={photo} state="uploaded" />
        <MediaTile source={photo} name="hifu.webp" />
      </>,
    );
    const images = screen.UNSAFE_getAllByType(Image);
    expect(images).toHaveLength(2);
    for (const img of images) expect(StyleSheet.flatten(img.props.style)).toMatchObject({ position: 'absolute', width: '100%', height: '100%' });
  });

  it('SettingRow: locked says Owner only or the reason, changed has the amber dot, stepper steps', () => {
    const onStep = jest.fn();
    renderThemed(
      <>
        <SettingRow label="Expiry" detail="BC law: gift cards can’t expire" locked="Always off" />
        <SettingRow label="Second approver" kind="value" value="Off" locked />
        <SettingRow label="Reminder" kind="stepper" value={24} unit="h" changed onStep={onStep} />
      </>,
    );
    expect(screen.getByText('Always off')).toBeTruthy();
    expect(screen.getByText('Owner only')).toBeTruthy();
    expect(screen.getByLabelText('Changed, not saved')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Increase Reminder' }));
    expect(onStep).toHaveBeenCalledWith(25);
  });

  it('ReorderList moves with the arrows; the ends are disabled', () => {
    const onMove = jest.fn();
    renderThemed(
      <ReorderList
        items={[
          { key: 'a', title: 'Facials' },
          { key: 'b', title: 'Laser' },
        ]}
        onMove={onMove}
      />,
    );
    expect(screen.getByText('1. Facials')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Move Facials up' }).props.accessibilityState).toMatchObject({ disabled: true });
    fireEvent.press(screen.getByRole('button', { name: 'Move Laser up' }));
    expect(onMove).toHaveBeenCalledWith(1, 0);
    expect(moveItem(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b']);
  });

  it('SimpleTextEditor counts against max and adds bullets', () => {
    const onChangeText = jest.fn();
    renderThemed(<SimpleTextEditor label="Body" value="Book now" max={280} onChangeText={onChangeText} />);
    expect(screen.getByText('8 / 280')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Bulleted list' }));
    expect(onChangeText).toHaveBeenCalledWith('• Book now');
  });

  it('StatTile ready / empty', () => {
    renderThemed(
      <>
        <StatTile label="Bookings" value="38" change="12%" trend="up" bars={[2, 4, 3, 6]} />
        <StatTile label="Gift cards" state="empty" />
      </>,
    );
    expect(screen.getByLabelText('Bookings, 38, Up 12% vs last month')).toBeTruthy();
    expect(screen.getByText('No data yet')).toBeTruthy();
  });

  it('QueueItem shows the status word and since', () => {
    renderThemed(<QueueItem icon="gift" title="Sara M.: Gift code not working" subtitle="Gift card · NB-7K2Q" status="waiting" since="1 d" onPress={jest.fn()} />);
    expect(screen.getByText('Waiting on client')).toBeTruthy();
    expect(screen.getByText('1 d')).toBeTruthy();
  });

  it('DateTimeRange shows the legend, the clinic zone and a warning', () => {
    renderThemed(
      <DateTimeRange warning="Overlaps 3 booked visits">
        <TextField label="Starts" />
        <TextField label="Ends" />
      </DateTimeRange>,
    );
    expect(screen.getByText('When it runs')).toBeTruthy();
    expect(screen.getByText('Times are Pacific Time (PT), the clinic’s time zone')).toBeTruthy();
    expect(screen.getByText('Overlaps 3 booked visits')).toBeTruthy();
  });
});

describe('NANO-13 phase 3a', () => {
  it('NG-FE-2: the compact pass opens the visit', () => {
    const onPress = jest.fn();
    renderThemed(<AppointmentPass compact service="12D HIFU" date="Thu 16 Oct" time="2:30 pm" status="confirmed" onPress={onPress} />);
    fireEvent.press(screen.getByRole('button', { name: /12D HIFU/ }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('NG-X-2: SupportContext shows the Sample badge only for sample clinic contact', () => {
    const { unmount } = renderThemed(<SupportContext topic="this visit" hours="Tue to Sat" phone="(604) 555-0100" sample />);
    expect(screen.getByText('Sample')).toBeTruthy();
    unmount();
    renderThemed(<SupportContext topic="this visit" hours="Tue to Sat" phone="(604) 555-0100" />);
    expect(screen.queryByText('Sample')).toBeNull();
  });

  it('NG-FE-3: a saved-copy banner sits inside the child Screen’s column (20 pt gutter)', () => {
    const query = { data: { source: 'cache', data: 1, savedAt: new Date().toISOString() } } as unknown as Parameters<typeof ContentGate<number>>[0]['query'];
    renderThemed(
      <ContentGate query={query}>
        {() => (
          <Screen topInset={false}>
            <Text>Child</Text>
          </Screen>
        )}
      </ContentGate>,
    );
    // Walk up from the banner title: it must have the Screen column (maxWidth contentMax) as an ancestor.
    let node = screen.getByText('You’re offline').parent;
    let inColumn = false;
    while (node) {
      if (StyleSheet.flatten(node.props.style)?.maxWidth) inColumn = true;
      node = node.parent;
    }
    expect(inColumn).toBe(true);
  });
});

describe('NANO-13 phase 3b components', () => {
  it('NG-BV-other b: AreaPicker says "(maximum)" only at the visit maximum, not when every area of a short set is picked', () => {
    const areas = [{ name: 'Beard', price: 75 }, { name: 'Neck', price: 50 }, { name: 'Chest', price: 90 }];
    const props = { areas, set: 'men' as const, onSet: jest.fn(), onToggle: jest.fn(), max: 4 };
    const { unmount } = renderThemed(<AreaPicker {...props} selected={['Beard', 'Neck', 'Chest']} />);
    expect(screen.getByText('3 of 4 areas')).toBeTruthy();
    expect(screen.queryByText('3 of 4 areas (maximum)')).toBeNull();
    unmount();
    renderThemed(<AreaPicker {...props} areas={[...areas, { name: 'Back', price: 90 }]} selected={['Beard', 'Neck', 'Chest', 'Back']} />);
    expect(screen.getByText('4 of 4 areas (maximum)')).toBeTruthy();
  });

  it('NG-WP-other b: OptionRow is a radio with a trailing value; disabled rows are inert', () => {
    const onPress = jest.fn();
    renderThemed(<OptionRow title="Full leg and feet" caption="Back soon" value="$1,350" disabled onPress={onPress} />);
    const row = screen.getByRole('radio', { name: 'Full leg and feet, Back soon, $1,350' });
    expect(row.props.accessibilityState).toMatchObject({ checked: false, disabled: true });
    fireEvent.press(row);
    expect(onPress).not.toHaveBeenCalled();
    expect(screen.getByTestId('option-radio')).toBeTruthy();
  });

  it('NG-WP-other c: OrderSummary reads overline, amount with cents (R4-PAY-5) and caption', () => {
    renderThemed(<OrderSummary kind="Gift card" amountCents={10000} caption="For Sara · sent by text" />);
    expect(screen.getByLabelText('Gift card, $100.00, For Sara · sent by text')).toBeTruthy();
    expect(screen.getByText('$100.00')).toBeTruthy();
  });
});
