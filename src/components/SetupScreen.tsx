import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { MAX_PLAYERS, MIN_PLAYERS, PlayerSetup, STARTING_LIFE } from '../game';
import { colors, playerColors } from '../theme';
import { Button } from './Button';

const COUNTS = Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, i) => MIN_PLAYERS + i);

type Props = {
  /** Players from the current game, used to prefill the form. */
  previous: PlayerSetup[] | null;
  onStart: (setup: PlayerSetup[]) => void;
  onCancel?: () => void;
};

export function SetupScreen({ previous, onStart, onCancel }: Props) {
  const [count, setCount] = useState(previous?.length ?? 4);
  // Always hold every seat so names survive changing the count back and forth.
  const [seats, setSeats] = useState<PlayerSetup[]>(() =>
    Array.from({ length: MAX_PLAYERS }, (_, i) => ({
      name: previous?.[i]?.name ?? '',
      hasPartner: previous?.[i]?.hasPartner ?? false,
    })),
  );
  const update = (index: number, change: Partial<PlayerSetup>) =>
    setSeats((all) => all.map((s, i) => (i === index ? { ...s, ...change } : s)));

  const start = () =>
    onStart(
      seats
        .slice(0, count)
        .map((s, i) => ({ ...s, name: s.name.trim() || `Player ${i + 1}` })),
    );

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.fill}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <Text style={styles.title}>New Commander game</Text>
        <Text style={styles.hint}>Everyone starts at {STARTING_LIFE} life.</Text>

        <Text style={styles.section}>Players</Text>
        <View style={styles.counts}>
          {COUNTS.map((n) => (
            <Pressable
              key={n}
              accessibilityRole="radio"
              accessibilityLabel={`${n} players`}
              accessibilityState={{ checked: n === count }}
              onPress={() => setCount(n)}
              style={[styles.count, n === count && styles.countSelected]}
            >
              <Text style={[styles.countText, n === count && styles.countTextSelected]}>{n}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.hint}>
          Turn on “2 commanders” for partner commanders. Their damage is tracked separately.
        </Text>
        {seats.slice(0, count).map((seat, i) => (
          <View key={i} style={styles.seat}>
            <View style={[styles.stripe, { backgroundColor: playerColors[i] }]} />
            <TextInput
              accessibilityLabel={`Player ${i + 1} name`}
              value={seat.name}
              onChangeText={(name) => update(i, { name })}
              placeholder={`Player ${i + 1}`}
              placeholderTextColor={colors.textMuted}
              maxLength={20}
              autoCorrect={false}
              style={styles.input}
            />
            <Text style={styles.partner}>2 commanders</Text>
            <Switch
              accessibilityLabel={`Player ${i + 1} has 2 commanders`}
              value={seat.hasPartner}
              onValueChange={(hasPartner) => update(i, { hasPartner })}
              trackColor={{ true: colors.accent, false: colors.surfaceRaised }}
              thumbColor={colors.text}
            />
          </View>
        ))}

        <Button label="Start game" primary onPress={start} style={styles.start} />
        {onCancel && <Button label="Back to current game" onPress={onCancel} />}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { padding: 20, gap: 12, width: '100%', maxWidth: 560, alignSelf: 'center' },
  title: { color: colors.text, fontSize: 26, fontWeight: '700' },
  section: { color: colors.text, fontSize: 18, fontWeight: '600', marginTop: 8 },
  hint: { color: colors.textMuted, fontSize: 15, lineHeight: 21 },
  counts: { flexDirection: 'row', gap: 8 },
  count: {
    flex: 1,
    minHeight: 52,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceRaised,
  },
  countSelected: { backgroundColor: colors.accent },
  countText: { color: colors.text, fontSize: 20, fontWeight: '700' },
  countTextSelected: { color: colors.onAccent },
  seat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 8,
    borderRadius: 12,
    backgroundColor: colors.surface,
  },
  stripe: { width: 8, alignSelf: 'stretch', borderRadius: 4 },
  input: { flex: 1, minWidth: 0, minHeight: 44, color: colors.text, fontSize: 17 },
  partner: { color: colors.textMuted, fontSize: 14 },
  start: { marginTop: 8, minHeight: 52 },
});
