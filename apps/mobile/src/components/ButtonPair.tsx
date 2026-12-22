import { Children, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { space } from '@nano/design-tokens';

/**
 * D-QA-87: two buttons keep one label size. They share a row while both fit at natural width, otherwise they stack
 * full width. `dialog` puts the second (confirm) button on top when stacked; reading order stays first-to-second.
 */
export function ButtonPair({ children, dialog = false }: { children: ReactNode; dialog?: boolean }) {
  return (
    <View style={[styles.row, { flexWrap: dialog ? 'wrap-reverse' : 'wrap' }]}>
      {Children.toArray(children).map((child, i) => (
        <View key={i} style={styles.item}>
          {child}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space['2'] },
  item: { flexGrow: 1, flexBasis: 'auto', maxWidth: '100%' },
});
