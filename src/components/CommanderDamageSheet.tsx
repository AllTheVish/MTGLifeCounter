import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Commander, LETHAL_COMMANDER_DAMAGE, Player } from '../game';
import { Angle } from '../seats';
import { colors, playerColors } from '../theme';
import { Button } from './Button';
import { Rotated } from './Rotated';

type Props = {
  player: Player;
  index: number;
  angle: Angle;
  commanders: Commander[];
  onDamage: (commander: string, amount: number) => void;
  onClose: () => void;
};

/** Full-screen entry of damage taken by one player, turned to face them. */
export function CommanderDamageSheet(props: Props) {
  const { player, index, angle, commanders, onDamage, onClose } = props;
  // Opponents first; the player's own commander only matters if it is stolen.
  const ordered = [
    ...commanders.filter((c) => c.owner !== index),
    ...commanders.filter((c) => c.owner === index),
  ];

  return (
    <Rotated angle={angle}>
      {({ width }) => (
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={styles.heading}>
              <Text numberOfLines={2} maxFontSizeMultiplier={1.3} style={styles.title}>
                Commander damage to {player.name}
              </Text>
              <Text maxFontSizeMultiplier={1.3} style={styles.subtitle}>
                {player.life} life. Damage here lowers it too.
              </Text>
            </View>
            <Button label="Done" primary onPress={onClose} />
          </View>
          <ScrollView contentContainerStyle={styles.list}>
            {ordered.map((c) => {
              const damage = player.commanderDamage[c.id] ?? 0;
              const lethal = damage >= LETHAL_COMMANDER_DAMAGE;
              const from = `from ${c.label}`;
              return (
                <View key={c.id} style={[styles.row, width >= 600 && styles.rowHalf]}>
                  <View style={[styles.stripe, { backgroundColor: playerColors[c.owner] }]} />
                  <View style={styles.source}>
                    <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={styles.label}>
                      {c.ownerName}
                    </Text>
                    <Text
                      maxFontSizeMultiplier={1.2}
                      style={[styles.total, lethal && styles.lethal]}
                    >
                      {c.ordinal ? `${c.ordinal}: ` : ''}
                      {damage} / {LETHAL_COMMANDER_DAMAGE}
                      {c.owner === index ? ' (own)' : ''}
                    </Text>
                  </View>
                  <Button
                    label="−1"
                    disabled={damage === 0}
                    accessibilityLabel={`Remove 1 damage ${from}`}
                    onPress={() => onDamage(c.id, -1)}
                    style={styles.step}
                  />
                  <Button
                    label="+1"
                    accessibilityLabel={`Add 1 damage ${from}`}
                    onPress={() => onDamage(c.id, 1)}
                    style={styles.step}
                  />
                  <Button
                    label="+5"
                    accessibilityLabel={`Add 5 damage ${from}`}
                    onPress={() => onDamage(c.id, 5)}
                    style={styles.step}
                  />
                </View>
              );
            })}
          </ScrollView>
        </View>
      )}
    </Rotated>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, padding: 12, gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heading: { flex: 1 },
  title: { color: colors.text, fontSize: 18, fontWeight: '700' },
  subtitle: { color: colors.textMuted, fontSize: 14 },
  list: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  row: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 8,
    borderRadius: 12,
    backgroundColor: colors.surface,
  },
  rowHalf: { width: '49%' },
  stripe: { width: 8, alignSelf: 'stretch', borderRadius: 4 },
  source: { flex: 1, paddingLeft: 4 },
  label: { color: colors.text, fontSize: 16, fontWeight: '600' },
  total: { color: colors.textMuted, fontSize: 16, fontVariant: ['tabular-nums'] },
  lethal: { color: colors.danger, fontWeight: '700' },
  step: { paddingHorizontal: 8, minWidth: 48, minHeight: 48 },
});
