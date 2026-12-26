import { Fragment, ReactNode, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Badge,
  BURST_MS,
  Commander,
  Counter,
  Defeat,
  isClose,
  LETHAL_COMMANDER_DAMAGE,
  LETHAL_POISON,
  Player,
  taxOf,
} from '../game';
import { Angle } from '../seats';
import { badges, colors, counters, playerColors } from '../theme';
import { useHold } from '../useHold';
import { Rotated } from './Rotated';

/** Space one damage chip takes, including the gap after it. */
const CHIP_WIDTH = 42;
/** Space between a tile's edge and its + or − sign. */
const SIGN_INSET = 16;
/** The same for the change that replaces the sign, and the padding inside it. */
const CHANGE_INSET = 8;
const CHANGE_PADDING = 6;
const HOLD_STEP = 10;

type Props = {
  player: Player;
  index: number;
  angle: Angle;
  commanders: Commander[];
  defeat: Defeat | null;
  isWinner: boolean;
  /** While a first player is being picked: whether this one is lit, dimmed or chosen. */
  spotlight?: 'lit' | 'dimmed' | 'chosen';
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
    const timer = setTimeout(() => setChange(0), BURST_MS);
    return () => clearTimeout(timer);
  }, [life]);
  return change;
}

const defeatText = (defeat: Defeat) => {
  if (defeat.reason === 'commander') return `Out: 21 from ${defeat.commander.label}`;
  return defeat.reason === 'poison' ? 'Out: 10 poison' : 'Out: no life left';
};

/** Counters in play, as icons to show and as words for screen readers. */
function summarize(player: Player) {
  const held = (Object.keys(counters) as Counter[])
    .map((key) => {
      const value = player.counters[key] ?? 0;
      return { ...counters[key], key, value, close: key === 'poison' && isClose(value, LETHAL_POISON) };
    })
    .filter((c) => c.value > 0);
  return {
    held,
    spoken: held.map((c) => `${c.value} ${c.name.toLowerCase()}`).join(', '),
  };
}

type LifeButtonProps = {
  name: string;
  sign: 1 | -1;
  /** Recent change in this direction, shown in place of the sign. */
  change: number;
  changeSize: number;
  onLife: (amount: number) => void;
};

/** Half of the tile. Tap for 1, hold to go by 10. */
function LifeButton({ name, sign, change, changeSize, onLife }: LifeButtonProps) {
  const hold = useHold(() => onLife(sign * HOLD_STEP));
  const symbol = sign > 0 ? '+' : '−';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}: ${sign > 0 ? 'gain' : 'lose'} 1 life`}
      accessibilityHint={`Hold to go by ${HOLD_STEP}`}
      onPress={() => onLife(sign)}
      {...hold}
      style={({ pressed }) => [
        styles.half,
        { alignItems: sign > 0 ? 'flex-end' : 'flex-start' },
        pressed && styles.halfPressed,
      ]}
    >
      <Text
        allowFontScaling={false}
        style={change ? [styles.change, { fontSize: changeSize }] : styles.sign}
      >
        {symbol}
        {change ? Math.abs(change) : ''}
      </Text>
    </Pressable>
  );
}

export function PlayerPanel(props: Props) {
  const { player, index, angle, commanders, defeat, isWinner, spotlight, holders } = props;
  const { onLife, onOpenCounters } = props;
  const change = useRecentChange(player.life);
  const hits = commanders
    .map((c) => ({ ...c, damage: player.commanderDamage[c.id] ?? 0 }))
    .map((c) => ({ ...c, close: isClose(c.damage, LETHAL_COMMANDER_DAMAGE) }))
    .filter((c) => c.damage > 0)
    .sort((a, b) => b.damage - a.damage);

  const summary = summarize(player);
  const taxes = commanders
    .filter((c) => c.owner === index)
    .map((c) => taxOf(player.casts[c.id] ?? 0));
  const taxed = taxes.some((tax) => tax > 0);
  const taxWidth = taxes.length > 1 ? 72 : 52;
  const held = (Object.keys(badges) as Badge[]).filter((key) => holders[key] === index);

  // One line under the name, showing the most urgent thing.
  let status: ReactNode = ' ';
  let spokenStatus = summary.spoken;
  if (defeat) status = spokenStatus = defeatText(defeat);
  else if (isWinner) status = spokenStatus = 'Winner!';
  else if (summary.held.length > 0) {
    status = summary.held.map((c, i) => (
      <Fragment key={c.key}>
        {i > 0 && ' '}
        <Text style={c.close && styles.close}>{`${c.icon}${c.value}${c.close ? ' ' : ''}`}</Text>
      </Fragment>
    ));
  }
  const spokenHits = hits.map(
    (hit) => `${hit.damage} from ${hit.label}${hit.close ? ', close to lethal' : ''}`,
  );

  return (
    <View
      style={[
        styles.panel,
        { backgroundColor: defeat ? colors.surface : playerColors[player.color] },
        (isWinner || spotlight === 'lit' || spotlight === 'chosen') && styles.winner,
        spotlight === 'dimmed' && styles.dimmed,
      ]}
    >
      <Rotated angle={angle}>
        {({ width, height }) => {
          // The middle limit keeps short landscape panels clear of the button below.
          const lifeSize = Math.min(height * 0.42, (height - 110) * 1.2, width * 0.3, 150);
          // What is left for chips beside the tax button, less this button's own padding.
          const chipSpace = width - taxWidth - 42;
          const fits = Math.floor(chipSpace / CHIP_WIDTH);
          // Showing "+n" for the rest takes some of that space.
          const maxChips =
            hits.length <= fits ? fits : Math.max(1, Math.floor((chipSpace - 22) / CHIP_WIDTH));
          // The change sits between the edge and the life total, so it shrinks to fit there.
          const digits = `${player.life}`.length;
          const beside = width / 2 - digits * lifeSize * 0.31 - CHANGE_INSET - 2 * CHANGE_PADDING - 8;
          const letters = `${Math.abs(change)}`.length + 1;
          const changeSize = Math.max(14, Math.min(40, lifeSize * 0.5, beside / (letters * 0.6)));
          const lifeButton = (sign: 1 | -1) => (
            <LifeButton
              name={player.name}
              sign={sign}
              change={Math.sign(change) === sign ? change : 0}
              changeSize={changeSize}
              onLife={onLife}
            />
          );
          return (
            <View style={styles.fill}>
              <View style={[StyleSheet.absoluteFill, styles.halves]}>
                {spotlight !== 'chosen' && lifeButton(-1)}
                {spotlight !== 'chosen' && lifeButton(1)}
              </View>
              <View style={styles.header}>
                <Text
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.2}
                  accessibilityLabel={[player.name, ...held.map((key) => badges[key].name)].join(
                    ', ',
                  )}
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
                  style={[styles.status, defeat && styles.defeated]}
                >
                  {status}
                </Text>
              </View>
              <View style={styles.lifeArea}>
                {spotlight === 'chosen' ? (
                  <Text
                    allowFontScaling={false}
                    accessibilityLiveRegion="polite"
                    accessibilityLabel={`${player.name} goes first`}
                    style={[styles.first, { fontSize: Math.min(width * 0.13, 40) }]}
                  >
                    Goes first!
                  </Text>
                ) : (
                  <Text
                    allowFontScaling={false}
                    accessibilityLiveRegion="polite"
                    accessibilityLabel={`${player.name}: ${player.life} life`}
                    style={[
                      styles.life,
                      { fontSize: lifeSize, lineHeight: lifeSize * 1.1 },
                      defeat && styles.lifeDefeated,
                    ]}
                  >
                    {player.life}
                  </Text>
                )}
              </View>
              <View style={styles.buttons}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={[`${player.name}: commander damage and counters`, ...spokenHits].join(
                    ', ',
                  )}
                  onPress={onOpenCounters}
                  style={({ pressed }) => [styles.damage, pressed && styles.damagePressed]}
                >
                  {hits.length === 0 && (
                    <Text maxFontSizeMultiplier={1.2} style={styles.damageText}>
                      Counters
                    </Text>
                  )}
                  {hits.slice(0, maxChips).map((hit) => (
                    <View key={hit.id} style={[styles.chip, hit.close && styles.chipClose]}>
                      <View style={[styles.dot, { backgroundColor: playerColors[hit.color] }]} />
                      <Text
                        maxFontSizeMultiplier={1.2}
                        style={[styles.damageText, hit.close && styles.closeText]}
                      >
                        {hit.damage}
                      </Text>
                    </View>
                  ))}
                  {hits.length > maxChips && (
                    <Text
                      maxFontSizeMultiplier={1.2}
                      style={[
                        styles.damageText,
                        hits[maxChips].close && [styles.chipClose, styles.closeText],
                      ]}
                    >
                      +{hits.length - maxChips}
                    </Text>
                  )}
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${player.name}: commander tax ${taxes.join(' and ')}`}
                  onPress={onOpenCounters}
                  style={({ pressed }) => [
                    styles.tax,
                    { width: taxWidth },
                    taxed && styles.taxDue,
                    pressed && styles.taxPressed,
                  ]}
                >
                  <Text
                    allowFontScaling={false}
                    style={[styles.taxLabel, taxed && styles.taxDueText]}
                  >
                    TAX
                  </Text>
                  <Text
                    allowFontScaling={false}
                    style={[styles.taxValue, taxed && styles.taxDueText]}
                  >
                    {taxes.map((tax) => `+${tax}`).join(' ')}
                  </Text>
                </Pressable>
              </View>
            </View>
          );
        }}
      </Rotated>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: 'transparent',
  },
  winner: { borderColor: colors.accent },
  dimmed: { opacity: 0.35 },
  fill: { flex: 1, alignItems: 'center', paddingVertical: 8 },
  halves: { flexDirection: 'row' },
  half: { flex: 1, justifyContent: 'center', paddingHorizontal: SIGN_INSET },
  halfPressed: { backgroundColor: 'rgba(255,255,255,0.14)' },
  sign: { color: colors.text, opacity: 0.75, fontSize: 34, fontWeight: '300' },
  change: {
    marginHorizontal: CHANGE_INSET - SIGN_INSET,
    paddingHorizontal: CHANGE_PADDING,
    borderRadius: 8,
    overflow: 'hidden',
    color: colors.background,
    backgroundColor: colors.text,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  first: { color: colors.text, fontWeight: '800' },
  header: { alignItems: 'center', maxWidth: '88%', pointerEvents: 'none' },
  name: { color: colors.text, fontSize: 15, fontWeight: '600' },
  // Fixed height so the life total does not jump when a status appears.
  status: { color: colors.text, fontSize: 15, fontWeight: '700', minHeight: 20 },
  defeated: { color: colors.danger },
  close: { color: colors.onDanger, backgroundColor: colors.danger, borderRadius: 6 },
  closeText: { color: colors.onDanger },
  lifeArea: { flex: 1, justifyContent: 'center', pointerEvents: 'none' },
  life: { color: colors.text, fontWeight: '800', fontVariant: ['tabular-nums'] },
  lifeDefeated: { color: colors.textMuted },
  buttons: { flexDirection: 'row', gap: 6 },
  tax: {
    minHeight: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.38)',
  },
  taxDue: { backgroundColor: colors.accent },
  taxPressed: { opacity: 0.7 },
  taxLabel: {
    color: colors.text,
    fontSize: 11,
    lineHeight: 13,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  taxValue: {
    color: colors.text,
    fontSize: 18,
    lineHeight: 21,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  taxDueText: { color: colors.onAccent },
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
  damageText: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  // Grows into the gap between chips, so a warning never changes how many fit.
  chipClose: {
    marginHorizontal: -3,
    paddingHorizontal: 3,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: colors.danger,
  },
  dot: { width: 12, height: 12, borderRadius: 6, borderWidth: 1.5, borderColor: colors.text },
});
