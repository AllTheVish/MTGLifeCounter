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
import { useUpdateReady } from '../appUpdate';
import { MAX_PLAYERS, MIN_PLAYERS, PlayerSetup, STARTING_LIFE } from '../game';
import { colors, playerColorNames, playerColors } from '../theme';
import { Button } from './Button';
import { UpdateNotice } from './UpdateNotice';

const COUNTS = Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, i) => MIN_PLAYERS + i);

type Props = {
  /** Players from the current game, used to prefill the form. */
  previous: PlayerSetup[] | null;
  /** Change the players of the current game instead of starting a new one. */
  editing: boolean;
  onSubmit: (setup: PlayerSetup[]) => void;
  onCancel?: () => void;
};

export function SetupScreen({ previous, editing, onSubmit, onCancel }: Props) {
  const [count, setCount] = useState(previous?.length ?? 4);
  // Always hold every seat so names survive changing the count back and forth.
  const [seats, setSeats] = useState<PlayerSetup[]>(() => {
    const free = playerColors.map((_, c) => c).filter((c) => !previous?.some((p) => p.color === c));
    return Array.from({ length: MAX_PLAYERS }, (_, i) => ({
      name: previous?.[i]?.name ?? '',
      hasPartner: previous?.[i]?.hasPartner ?? false,
      color: previous?.[i]?.color ?? free.shift()!,
    }));
  });
  /** The seat whose palette is open. */
  const [coloring, setColoring] = useState<number | null>(null);
  const updateReady = useUpdateReady();
  const update = (index: number, change: Partial<PlayerSetup>) =>
    setSeats((all) => all.map((s, i) => (i === index ? { ...s, ...change } : s)));

  /** A color already in use is swapped, so everyone always has their own. */
  const recolor = (index: number, color: number) => {
    setSeats((all) =>
      all.map((s, i) => {
        if (i === index) return { ...s, color };
        return s.color === color ? { ...s, color: all[index].color } : s;
      }),
    );
    setColoring(null);
  };

  const submit = () =>
    onSubmit(
      seats
        .slice(0, count)
        .map((s, i) => ({ ...s, name: s.name.trim() || `Player ${i + 1}` })),
    );

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.fill}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        {updateReady && !editing && (
          <UpdateNotice note={previous ? 'Your current game is kept.' : undefined} />
        )}
        <Text style={styles.title}>{editing ? 'Edit players' : 'New Commander game'}</Text>
        <Text style={styles.hint}>
          {editing
            ? 'Life totals and counters stay as they are.'
            : `Everyone starts at ${STARTING_LIFE} life.`}
        </Text>

        {!editing && <Text style={styles.section}>Players</Text>}
        {!editing && (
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
        )}

        <Text style={styles.hint}>
          Tap a color to change it. Turn on “2 commanders” for partner commanders. Their damage is
          tracked separately.
        </Text>
        {seats.slice(0, count).map((seat, i) => (
          <View key={i} style={styles.seat}>
            <View style={styles.seatRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Player ${i + 1} color: ${playerColorNames[seat.color]}`}
                accessibilityState={{ expanded: coloring === i }}
                onPress={() => setColoring(coloring === i ? null : i)}
                style={[
                  styles.swatch,
                  { backgroundColor: playerColors[seat.color] },
                  coloring === i && styles.swatchSelected,
                ]}
              />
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
            {coloring === i && (
              <View accessibilityRole="radiogroup" style={styles.palette}>
                {playerColors.map((color, c) => {
                  const user = seats.slice(0, count).findIndex((s) => s.color === c);
                  return (
                    <Pressable
                      key={color}
                      accessibilityRole="radio"
                      accessibilityLabel={
                        playerColorNames[c] +
                        (user >= 0 && user !== i ? `, swap with player ${user + 1}` : '')
                      }
                      accessibilityState={{ checked: c === seat.color }}
                      onPress={() => recolor(i, c)}
                      style={[
                        styles.paletteColor,
                        { backgroundColor: color },
                        c === seat.color && styles.swatchSelected,
                      ]}
                    >
                      {/* Whoever already has this color; picking it swaps. */}
                      <Text allowFontScaling={false} style={styles.paletteText}>
                        {user >= 0 ? user + 1 : ''}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>
        ))}

        <Button
          label={editing ? 'Save' : 'Start game'}
          primary
          onPress={submit}
          style={styles.start}
        />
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
  seat: { gap: 8, padding: 8, borderRadius: 12, backgroundColor: colors.surface },
  seatRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  swatch: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 3,
    borderColor: 'transparent',
  },
  swatchSelected: { borderColor: colors.text },
  palette: { flexDirection: 'row', gap: 6 },
  paletteColor: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    borderWidth: 3,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  paletteText: { color: colors.text, fontSize: 15, fontWeight: '700' },
  input: { flex: 1, minWidth: 0, minHeight: 44, color: colors.text, fontSize: 17 },
  partner: { color: colors.textMuted, fontSize: 14 },
  start: { marginTop: 8, minHeight: 52 },
});
