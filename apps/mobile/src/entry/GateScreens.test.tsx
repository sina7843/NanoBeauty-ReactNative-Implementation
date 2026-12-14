import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { join } from 'node:path';
import { BackHandler, Linking, Platform } from 'react-native';

jest.mock('expo-application', () => ({ nativeApplicationVersion: '1.0.0', applicationId: 'com.nanobeauty.app.dev' }));
jest.mock('../config/env', () => ({ getEnv: () => ({ appVariant: 'development', apiUrl: null }) }));
let mockSettings: unknown;
jest.mock('../settings/useSettings', () => ({
  useSettings: () => ({ data: { data: mockSettings, source: 'network' }, isPending: false, isError: false, refetch: jest.fn() }),
}));

const APP_DIR = join(__dirname, '../app');
jest.setTimeout(30_000);

const gate = (app: object, phone: string | null = null) => ({
  settings: { bookingMode: 'handoff', clinicHours: null, sample: true },
  clinic: { timezone: 'America/Vancouver', phone, address: '555 6th St #130', directionsUrl: null, supportReplyTime: '1 business day' },
  app: { minimumVersion: { ios: '1.0.0', android: '1.0.0' }, storeUrl: { ios: null, android: null }, maintenance: null, ...app },
});
const maintenance = (phone: string | null = null) => gate({ maintenance: { until: new Date(Date.now() + 3_600_000).toISOString() } }, phone);

describe('R5-ENT-1: ENT-02 / ENT-03 always have a working way out', () => {
  it('ENT-03 without a clinic phone: Call the clinic opens SUP-03 in the gate with the address and Directions; Back returns', async () => {
    mockSettings = maintenance();
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
    renderRouter(APP_DIR, { initialUrl: '/home' });
    expect(await screen.findByText('Back shortly')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Call the clinic' }));
    expect(await screen.findByText('Help with Nano Beauty')).toBeTruthy();
    expect(screen.getByText('555 6th St #130')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Directions' }));
    expect(open).toHaveBeenCalledWith(expect.stringContaining(encodeURIComponent('555 6th St #130')));
    fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    expect(await screen.findByText('Back shortly')).toBeTruthy();
    open.mockRestore();
  });

  it('with a clinic phone the card offers Call and Text, no Directions; Android back returns to the gate', async () => {
    mockSettings = maintenance('604-555-0100');
    const back = jest.spyOn(BackHandler, 'addEventListener');
    renderRouter(APP_DIR, { initialUrl: '/home' });
    fireEvent.press(await screen.findByRole('button', { name: 'Call the clinic' }));
    expect(await screen.findByRole('button', { name: 'Call' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Text' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Directions' })).toBeNull();
    const handler = back.mock.calls.filter(([event]) => event === 'hardwareBackPress').at(-1)![1];
    let handled: boolean | null | undefined;
    act(() => {
      handled = (handler as () => boolean)();
    });
    expect(handled).toBe(true);
    expect(await screen.findByText('Back shortly')).toBeTruthy();
    back.mockRestore();
  });

  it('ENT-02 on iOS without the App Store link: Update now is disabled, the caption says why, Call the clinic works', async () => {
    expect(Platform.OS).toBe('ios');
    mockSettings = gate({ minimumVersion: { ios: '2.0.0', android: '2.0.0' } });
    renderRouter(APP_DIR, { initialUrl: '/home' });
    expect(await screen.findByText('Time for an update')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Update now' })).toBeDisabled();
    expect(screen.getByText("The App Store link isn't ready yet. Call the clinic if you need to book.")).toBeTruthy();
    const call = screen.getByRole('button', { name: 'Call the clinic' });
    expect(call).toBeEnabled();
    fireEvent.press(call);
    expect(await screen.findByText('Help with Nano Beauty')).toBeTruthy();
  });

  it('R5-DS-1: the entry column is held to the 560 content width', async () => {
    mockSettings = maintenance();
    renderRouter(APP_DIR, { initialUrl: '/home' });
    await screen.findByText('Back shortly');
    const columns = screen.UNSAFE_root.findAll((n) => n.props.contentContainerStyle !== undefined);
    const flat = columns.map((n) => Object.assign({}, ...[n.props.contentContainerStyle].flat(3).filter(Boolean)));
    expect(flat).toContainEqual(expect.objectContaining({ maxWidth: 560, alignSelf: 'center' }));
  });
});
