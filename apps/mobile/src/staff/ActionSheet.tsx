import { ScrollView, StyleSheet, View, Modal } from 'react-native';
import { IconButton, ListGroup, ListRow, Sheet, type IconName } from '../components';
import { t } from '../i18n';
import { useTheme } from '../theme/ThemeProvider';

/** One row of a "More actions" sheet (STF-05 view=menu, STF-39 entry point). */
export type SheetAction = { label: string; caption?: string; icon?: IconName; destructive?: boolean; onPress: () => void };

/** DS IconButton dots-three, labelled "More actions for {name}" (N-STF-3). */
export function MoreButton({ name, onPress }: { name: string; onPress: () => void }) {
  return <IconButton icon="dots-three" label={t('stf.more', { name })} size="sm" onPress={onPress} />;
}

/** Bottom sheet listing a row's allowed actions; picking one closes the sheet first, then runs it. */
export function ActionSheet({ title, actions, onClose }: { title: string | null; actions: SheetAction[]; onClose: () => void }) {
  const { colors } = useTheme();
  return (
    <Modal visible={title !== null} animationType="slide" presentationStyle="pageSheet" transparent={false} onRequestClose={onClose}>
      <View style={[styles.flex, { backgroundColor: colors.surfaceRaised }]}>
        <ScrollView contentContainerStyle={styles.grow}>
          <Sheet title={title ?? ''} onClose={onClose}>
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
                    onClose();
                    a.onPress();
                  }}
                />
              ))}
            </ListGroup>
          </Sheet>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  grow: { flexGrow: 1 },
});
