import { space } from '@nano/design-tokens';
import { Platform, StyleSheet } from 'react-native';
import { Icon } from '../components/Icon';
import { FocusPressable } from '../components/press';
import { Text } from '../theme/Text';
import { useTheme } from '../theme/ThemeProvider';

/**
 * A drawn header back that looks like the native one and the design-system TopBar back (R4-PAY-13): iOS caret-left 24 +
 * the label in `body` (primary); Android the caret alone in ink, 48 wide. For modal first screens and Close buttons,
 * where the native header draws no back.
 */
export function HeaderBack({ label, onPress, icon = 'caret-left' }: { label: string; onPress: () => void; icon?: 'caret-left' | 'x' }) {
  const { colors } = useTheme();
  const ios = Platform.OS === 'ios';
  return (
    <FocusPressable accessibilityRole="button" accessibilityLabel={label} hitSlop={8} onPress={onPress} style={styles.back}>
      <Icon name={icon} size={24} color={ios ? colors.primary : colors.ink} />
      {ios ? (
        <Text variant="body" style={{ color: colors.primary }}>
          {label}
        </Text>
      ) : null}
    </FocusPressable>
  );
}

const styles = StyleSheet.create({
  back: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 48, minWidth: 48, paddingHorizontal: space['2'] },
});
