import { radius, space } from '@nano/design-tokens';
import { router, type Href } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { Banner, Button, SegmentedControl, Skeleton } from '../components';
import { t } from '../i18n';
import { PreviewTheme, useTheme } from '../theme/ThemeProvider';
import { StaffScreen } from './StaffScreen';

type Mode = 'light' | 'dark' | 'large';
const MODES: Mode[] = ['light', 'dark', 'large'];
const LABEL = { light: 'cmp.previewLight', dark: 'cmp.previewDark', large: 'cmp.previewLarge' } as const;

/**
 * STF-07 frame for every draft preview (R4-STF-3, R4-STF-6): StaffBar "Preview" with no back link (system back and
 * swipe still work), Banner "Preview only", "Preview as" Light | Dark | Large text, the customer component on the
 * customer background, and "Back to editing" in the footer. Nothing is published here.
 */
export function PreviewFrame({ bannerBody, back, children }: { bannerBody: string; back: Href; children: ReactNode | null }) {
  const { scheme } = useTheme();
  const [mode, setMode] = useState<Mode>(scheme);
  return (
    <StaffScreen
      title={t('cmp.preview')}
      back={null}
      footer={
        <Button variant="secondary" fullWidth onPress={() => (router.canGoBack() ? router.back() : router.replace(back))}>
          {t('cmp.backToEdit')}
        </Button>
      }
    >
      <Banner tone="info" title={t('cmp.previewOnly')}>
        {bannerBody}
      </Banner>
      <SegmentedControl label={t('cmp.previewAs')} options={MODES.map((m) => t(LABEL[m]))} value={t(LABEL[mode])} onChange={(v) => setMode(MODES.find((m) => t(LABEL[m]) === v)!)} />
      {children ? (
        <PreviewTheme scheme={mode === 'large' ? scheme : mode} scale={mode === 'large' ? 1.3 : 1}>
          <PreviewSurface>{children}</PreviewSurface>
        </PreviewTheme>
      ) : (
        <Skeleton lines={4} />
      )}
    </StaffScreen>
  );
}

/** The customer background behind the preview, in the preview's own scheme (tokens, R4-STF-6). */
function PreviewSurface({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return <View style={{ backgroundColor: colors.bg, padding: space['3'], borderRadius: radius.lg, gap: space['3'] }}>{children}</View>;
}
