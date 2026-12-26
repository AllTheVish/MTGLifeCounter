import { StyleSheet, Text, View } from 'react-native';
import { applyUpdate } from '../appUpdate';
import { colors } from '../theme';
import { Button } from './Button';

export function UpdateNotice({ note }: { note?: string }) {
  return (
    <View style={styles.notice}>
      <View style={styles.words}>
        <Text style={styles.title}>Update ready</Text>
        {note && <Text style={styles.note}>{note}</Text>}
      </View>
      <Button label="Update now" primary onPress={applyUpdate} />
    </View>
  );
}

const styles = StyleSheet.create({
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.accent,
    backgroundColor: colors.surface,
  },
  words: { flex: 1 },
  title: { color: colors.text, fontSize: 16, fontWeight: '700' },
  note: { color: colors.textMuted, fontSize: 14 },
});
