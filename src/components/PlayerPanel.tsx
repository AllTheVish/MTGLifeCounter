import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Badge, Commander, Counter, Defeat, Player, taxOf } from '../game';
import { Angle } from '../seats';
import { badges, colors, counters, playerColors } from '../theme';
import { Rotated } from './Rotated';

/** Space one damage chip takes, including the gap after it. */
const CHIP_WIDTH = 42;

type Props = {
  player: Player;
  index: number;
  angle: Angle;
  commanders: Commander[];
  defeat: Defeat | null;
  isWinner: boolean;
  onLife: (amount: number) => void;
  holders: Record<Badge, number | null>;
  onOpenCounters: () => void;
};

/** Running total of recent life changes, e.g. "-7" after seven quick taps. */
function useRecentChange(life: number) {
  const [change, setChange] = useState(0);
  const previous = useRef(life);
  useEffect(() => {
    const amount = life - previous.current;
    previous.current = life;
    if (amount !== 0) setChange((c) => c + amount);
    const timer = setTimeout(() => setChange(0), 1500);
    return () => clearTimeout(timer);
  }, [life]);
  return change;
}

const defeatText = (defeat: Defeat) => {
  if (defeat.reason === 'commander') return `Out: 21 from ${defeat.commander.label}`;
  return defeat.reason === 'poison' ? 'Out: 10 poison' : 'Out: no life left';
};

/** Counters in play, as icons to show and as words for screen readers. */
function summarize(player: Player, own: Commander[]) {
  const held = (Object.keys(counters) as Counter[])
    .map((key) => ({ ...counters[key], value: player.counters[key] ?? 0 }))
    .filter((c) => c.value > 0);
  const taxes = own.map((c) => taxOf(player.casts[c.id] ?? 0));
  const taxed = taxes.some((tax) => tax > 0);
  return {
    text: [
      ...held.map((c) => `${c.icon}${c.value}`),
      ...(taxed ? [`Tax ${taxes.join('/')}`] : []),
    ].join(' '),
    spoken: [
      ...held.map((c) => `${c.value} ${c.name.toLowerCase()}`),
      ...(taxed ? [`commander tax ${taxes.join(' and ')}`] : []),
    ].join(', '),
  };
}

export function PlayerPanel(props: Props) {
  const { player, index, angle, commanders, defeat, isWinner, holders } = props;
  const { onLife, onOpenCounters } = props;
  const change = useRecentChange(player.life);
  const hits = commanders
    .map((c) => ({ ...c, damage: player.commanderDamage[c.id] ?? 0 }))
    .filter((c) => c.damage > 0)
    .sort((a, b) => b.damage - a.damage);

  const summary = summarize(player, commanders.filter((c) => c.owner === index));
  const held = (Object.keys(badges) as Badge[]).filter((key) => holders[key] === index);

  // One line under the name, showing the most urgent thing.
  let status = summary.text || ' ';
  let spokenStatus = summary.spoken;
  const showsSummary = !defeat && !isWinner && change === 0;
  if (defeat) status = spokenStatus = defeatText(defeat);
  else if (isWinner) status = spokenStatus = 'Winner!';
  else if (change !== 0) status = spokenStatus = change > 0 ? `+${change}` : `−${-change}`;

  const half = (sign: 1 | -1) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${player.name}: ${sign > 0 ? 'gain' : 'lose'} 1 life`}
      accessibilityHint="Hold to change by 10"
      onPress={() => onLife(sign)}
      onLongPress={() => onLife(sign * 10)}
      style={({ pressed }) => [
        styles.half,
        { alignItems: sign > 0 ? 'flex-end' : 'flex-start' },
        pressed && styles.halfPressed,
      ]}
    >
      <Text allowFontScaling={false} style={styles.sign}>
        {sign > 0 ? '+' : '−'}
      </Text>
    </Pressable>
  );

  return (
    <View
      style={[
        styles.panel,
        { backgroundColor: defeat ? colors.surface : playerColors[index] },
        isWinner && styles.winner,
      ]}
    >
      <Rotated angle={angle}>
        {({ width, height }) => {
          // The middle limit keeps short landscape panels clear of the button below.
          const lifeSize = Math.min(height * 0.42, (height - 110) * 1.2, width * 0.3, 150);
          // Leave room for the button's padding and the "+n" overflow count.
          const maxChips = Math.max(1, Math.floor((width - 44) / CHIP_WIDTH));
          return (
            <View style={styles.fill}>
              <View style={[StyleSheet.absoluteFill, styles.halves]}>
                {half(-1)}
                {half(1)}
              </View>
              <View style={styles.header}>
                <Text
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.2}
                  accessibilityLabel={[player.name, ...held.map((key) => badges[key].name)].join(', ')}
                  style={styles.name}
                >
                  {held.map((key) => `${badges[key].icon} `)}
                  {player.name}
                </Text>
                <Text
                  numberOfLines={1}
                  accessibilityLabel={spokenStatus || undefined}
                  maxFontSizeMultiplier={1.2}
                  accessibilityLiveRegion="polite"
                  style={[styles.status, showsSummary && styles.summary, defeat && styles.defeated]}
                >
                  {status}
                </Text>
              </View>
              <View style={styles.lifeArea}>
                <Text
                  allowFontScaling={false}
                  accessibilityLabel={`${player.name}: ${player.life} life`}
                  style={[
                    styles.life,
                    { fontSize: lifeSize, lineHeight: lifeSize * 1.1 },
                    defeat && styles.lifeDefeated,
                  ]}
                >
                  {player.life}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${player.name}: commander damage and counters`}
                onPress={onOpenCounters}
                style={({ pressed }) => [styles.damage, pressed && styles.damagePressed]}
              >
                {hits.length === 0 && (
                  <Text maxFontSizeMultiplier={1.2} style={styles.damageText}>
                    Counters
                  </Text>
                )}
                {hits.slice(0, maxChips).map((hit) => (
                  <View key={hit.id} style={styles.chip}>
                    <View style={[styles.dot, { backgroundColor: playerColors[hit.owner] }]} />
                    <Text maxFontSizeMultiplier={1.2} style={styles.damageText}>
                      {hit.damage}
                    </Text>
                  </View>
                ))}
                {hits.length > maxChips && (
                  <Text maxFontSizeMultiplier={1.2} style={styles.damageText}>
                    +{hits.length - maxChips}
                  </Text>
                )}
              </Pressable>
            </View>
          );
        }}
      </Rotated>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { flex: 1, borderRadius: 16, overflow: 'hidden', borderWidth: 3, borderColor: 'transparent' },
  winner: { borderColor: colors.accent },
  fill: { flex: 1, alignItems: 'center', paddingVertical: 8 },
  halves: { flexDirection: 'row' },
  half: { flex: 1, justifyContent: 'center', paddingHorizontal: 16 },
  halfPressed: { backgroundColor: 'rgba(255,255,255,0.14)' },
  sign: { color: colors.text, opacity: 0.75, fontSize: 34, fontWeight: '300' },
  header: { alignItems: 'center', maxWidth: '88%', pointerEvents: 'none' },
  name: { color: colors.text, fontSize: 15, fontWeight: '600' },
  // Fixed height so the life total does not jump when a status appears.
  status: { color: colors.text, fontSize: 15, fontWeight: '700', minHeight: 20 },
  // Smaller, so every counter at once still fits a six-player panel.
  summary: { fontSize: 13 },
  defeated: { color: colors.danger },
  lifeArea: { flex: 1, justifyContent: 'center', pointerEvents: 'none' },
  life: { color: colors.text, fontWeight: '800', fontVariant: ['tabular-nums'] },
  lifeDefeated: { color: colors.textMuted },
  damage: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.38)',
  },
  damagePressed: { backgroundColor: 'rgba(0,0,0,0.6)' },
  damageText: { color: colors.text, fontSize: 15, fontWeight: '600', fontVariant: ['tabular-nums'] },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dot: { width: 12, height: 12, borderRadius: 6, borderWidth: 1.5, borderColor: colors.text },
});
