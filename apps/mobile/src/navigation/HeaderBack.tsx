import { space } from '@nano/design-tokens';
import { useNavigation } from 'expo-router';
import { Platform, StyleSheet } from 'react-native';
import { Icon } from '../components/Icon';
import { FocusPressable } from '../components/press';
import { t } from '../i18n';
import { Text } from '../theme/Text';
import { useTheme } from '../theme/ThemeProvider';

/**
 * The one header back (R4-PAY-13, D-QA-58): caret-left 24 in ink on both platforms; iOS adds the label in `body`
 * (primary), Android shows the caret alone, 48 wide. Every pushed stack screen gets it via `stackHeader`; modal first
 * screens and Close buttons draw it themselves.
 */
export function HeaderBack({ label, onPress, icon = 'caret-left' }: { label: string; onPress: () => void; icon?: 'caret-left' | 'x' }) {
  const { colors } = useTheme();
  const ios = Platform.OS === 'ios';
  return (
    <FocusPressable accessibilityRole="button" accessibilityLabel={label} hitSlop={8} onPress={onPress} style={styles.back}>
      <Icon name={icon} size={24} color={colors.ink} />
      {ios ? (
        <Text variant="body" style={{ color: colors.primary }}>
          {label}
        </Text>
      ) : null}
    </FocusPressable>
  );
}

/**
 * F10: the back of a pushed screen (`stackHeader` headerLeft). The label is the screen's `headerBackTitle` or the
 * previous title, as the native one; system Back, predictive back and the iOS edge swipe stay native.
 */
export function StackBack({ label }: { label?: string }) {
  const navigation = useNavigation();
  return <HeaderBack label={label || t('common.back')} onPress={() => navigation.goBack()} />;
}

const styles = StyleSheet.create({
  back: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 48, minWidth: 48, paddingHorizontal: space['2'] },
});
