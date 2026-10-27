import { giftFaceDefault, giftFaces, primitive, radius, space } from '@nano/design-tokens';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { t } from '../i18n';
import { Text } from '../theme/Text';
import { useTheme } from '../theme/ThemeProvider';
import { useColumns } from './grid';
import { Icon, type IconName } from './Icon';
import { FocusPressable } from './press';

/** bundle.js `GIFT_TONES`: colour + icon faces stay the v1 look until the clinic supplies artwork (D-QA-05). */
export const GIFT_TONES: Record<string, readonly [string, IconName]> = {
  birthday: [giftFaces.birthday, 'gift'],
  thanks: [giftFaces.thanks, 'sparkle'],
  holiday: [giftFaces.holiday, 'star'],
  love: [giftFaces.love, 'sparkle'],
  congrats: [giftFaces.congrats, 'star'],
  selfcare: [giftFaces.selfcare, 'sparkle'],
};
const DEFAULT_TONE = [giftFaceDefault, 'gift'] as const;
export const giftTone = (key: string): readonly [string, IconName] => GIFT_TONES[key] ?? DEFAULT_TONE;

export interface GiftDesignOption {
  key: string;
  name: string;
}

/**
 * Gift design radio group (WAL-13): three columns, colour faces (ratio 1.58) with a white icon and caption, the
 * selected one in a 2 px primary ring with a check-circle badge. `loading` shows a spinner on every face.
 */
export function GiftDesignPicker({
  designs,
  selected,
  loading,
  hidden = [],
  onSelect,
}: {
  designs: GiftDesignOption[];
  selected?: string | null;
  loading?: boolean;
  /** STF-17: faces the clinic hid from customers, shown faded with "Hidden" (NG-ST-18). */
  hidden?: string[];
  onSelect?: (key: string) => void;
}) {
  const { colors } = useTheme();
  // `.nb-gdp`: repeat(3, minmax(0, 1fr)) with an 8 dp gap, so a lone last tile stays one column wide.
  const { onLayout, cell } = useColumns(3, space['2'], '31.5%');
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={t('giftui.designLabel')} onLayout={onLayout} style={styles.grid}>
      {designs.map((design) => {
        const [tone, icon] = giftTone(design.key);
        const on = selected === design.key;
        const off = hidden.includes(design.key);
        return (
          <View key={design.key} testID="gift-cell" style={cell}>
            <FocusPressable
              accessibilityRole="radio"
              accessibilityState={{ checked: on, disabled: !!loading }}
              accessibilityLabel={loading ? t('giftui.loadingDesign') : off ? `${design.name}, ${t('giftui.hidden')}` : design.name}
              disabled={loading}
              onPress={() => onSelect?.(design.key)}
              style={[styles.item, { borderColor: on ? colors.primary : 'transparent' }]}
            >
              <View style={[styles.face, { backgroundColor: loading ? colors.surfaceMuted : tone }, off && styles.off]}>
                {loading ? (
                  <ActivityIndicator size="small" color={colors.inkMuted} />
                ) : (
                  <>
                    <Icon name={icon} size={22} color={primitive['porcelain-0']} />
                    <Text variant="caption" strong numberOfLines={1} style={styles.label}>
                      {design.name}
                    </Text>
                  </>
                )}
              </View>
            </FocusPressable>
            {off ? (
              <Text variant="caption" tone="inkMuted" style={styles.hiddenLabel}>
                {t('giftui.hidden')}
              </Text>
            ) : null}
            {on ? (
              <View pointerEvents="none" style={[styles.check, { backgroundColor: colors.bg }]}>
                <Icon name="check-circle" size={18} tone="primary" />
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space['2'] },
  item: { padding: 3, borderRadius: radius.md, borderWidth: 2 },
  face: { aspectRatio: 1.58, borderRadius: 10, alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: space['1'] },
  label: { color: primitive['porcelain-0'] },
  off: { opacity: 0.4 },
  hiddenLabel: { textAlign: 'center', marginTop: 2 },
  check: { position: 'absolute', top: -6, right: -6, borderRadius: radius.full },
});
