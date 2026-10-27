import { useRef } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { IconButton, ListGroup, ListRow, Sheet, type IconName } from '../components';
import { t } from '../i18n';
import { useTheme } from '../theme/ThemeProvider';

/** One row of a "More actions" sheet (STF-05 view=menu, STF-39 entry point). */
export type SheetAction = { label: string; caption?: string; icon?: IconName; destructive?: boolean; onPress: () => void };

/** DS IconButton dots-three, labelled "More actions for {name}" (N-STF-3). */
export function MoreButton({ name, onPress }: { name: string; onPress: () => void }) {
  return <IconButton icon="dots-three" label={t('stf.more', { name })} size="sm" onPress={onPress} />;
}

/** iOS can't present the next Modal (the STF-39 confirm) while this one is still animating away. */
const IOS_DISMISS_FALLBACK_MS = 400;

/**
 * DS Sheet over the scrim at the bottom of the screen (STF-05 view=menu, R4-STF-2), on iOS and Android alike.
 * Picking a row closes the sheet and runs the action once it has gone: iOS from Modal onDismiss (or a short fallback),
 * Android on the next tick — so the confirm dialog it opens always shows.
 */
export function ActionSheet({ title, actions, onClose }: { title: string | null; actions: SheetAction[]; onClose: () => void }) {
  const { colors } = useTheme();
  const pending = useRef<(() => void) | null>(null);
  const runPending = () => {
    const f = pending.current;
    pending.current = null;
    f?.();
  };
  return (
    <Modal visible={title !== null} transparent animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose} onDismiss={runPending}>
      <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]} accessibilityRole="button" accessibilityLabel={t('common.close')} onPress={onClose} />
      <View style={styles.bottom} pointerEvents="box-none">
        <View style={styles.sheet}>
          <Sheet title={title ?? ''} onClose={onClose}>
            <ScrollView style={styles.scroll}>
              <ListGroup>
                {actions.map((a) => (
                  <ListRow
                    key={a.label}
                    icon={a.icon}
                    title={a.label}
                    subtitle={a.caption}
                    destructive={a.destructive}
                    chevron={false}
                    onPress={() => {
                      pending.current = a.onPress;
                      onClose();
                      setTimeout(runPending, Platform.OS === 'ios' ? IOS_DISMISS_FALLBACK_MS : 0);
                    }}
                  />
                ))}
              </ListGroup>
            </ScrollView>
          </Sheet>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  bottom: { flex: 1, justifyContent: 'flex-end' },
  sheet: { maxHeight: '80%' },
  scroll: { flexGrow: 0 },
});
