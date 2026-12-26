import { ReactNode, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  Badge,
  Commander,
  Counter,
  isClose,
  LETHAL_COMMANDER_DAMAGE,
  LETHAL_POISON,
  Player,
  taxOf,
} from '../game';
import { Angle } from '../seats';
import { badges, colors, counters, playerColors } from '../theme';
import { useHold } from '../useHold';
import { Button } from './Button';
import { Rotated } from './Rotated';

const PADDING = 12;
const GAP = 8;
const HOLD_STEP = 5;

const tabs = { commander: 'Commander', other: 'Other counters' };
type Tab = keyof typeof tabs;

type Props = {
  players: Player[];
  index: number;
  angle: Angle;
  commanders: Commander[];
  holders: Record<Badge, number | null>;
  onDamage: (commander: string, amount: number) => void;
  onCast: (commander: string, amount: number) => void;
  onCounter: (counter: Counter, amount: number) => void;
  onBadge: (badge: Badge, holder: number | null) => void;
  onClose: () => void;
};

/** Everything tracked for one player besides life, full screen and facing them. */
export function CountersSheet(props: Props) {
  const { players, index, angle, commanders, holders } = props;
  const { onDamage, onCast, onCounter, onBadge, onClose } = props;
  const [tab, setTab] = useState<Tab>('commander');
  const player = players[index];
  const own = commanders.filter((c) => c.owner === index);
  // Opponents first; the player's own commander only matters if it is stolen.
  const sources = [...commanders.filter((c) => c.owner !== index), ...own];

  return (
    <Rotated angle={angle}>
      {({ width }) => {
        const wide = width >= 600;
        const columns = (count: number) => ({
          width: Math.floor((width - 2 * PADDING - GAP * (count - 1)) / count),
        });
        const card = columns(wide ? 3 : 2);
        const half = columns(wide ? 2 : 1);
        const tabBar = (
          <View accessibilityRole="tablist" style={[styles.tabs, wide && styles.tabsWide]}>
            {(Object.keys(tabs) as Tab[]).map((key) => (
              <Pressable
                key={key}
                accessibilityRole="tab"
                accessibilityState={{ selected: key === tab }}
                onPress={() => setTab(key)}
                style={[styles.tab, key === tab && styles.tabSelected]}
              >
                <Text
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.2}
                  style={[styles.tabText, key === tab && styles.tabTextSelected]}
                >
                  {tabs[key]}
                </Text>
              </Pressable>
            ))}
          </View>
        );

        return (
          <View style={styles.sheet}>
            <View style={styles.header}>
              <View style={[styles.life, { backgroundColor: playerColors[player.color] }]}>
                <Text
                  allowFontScaling={false}
                  accessibilityLabel={`${player.life} life`}
                  style={styles.lifeText}
                >
                  {player.life}
                </Text>
              </View>
              <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={styles.title}>
                {player.name}
              </Text>
              {wide && tabBar}
              <Button label="Done" primary onPress={onClose} />
            </View>
            {!wide && tabBar}

            {/* The key returns the list to the top when the tab changes. */}
            <ScrollView key={tab} contentContainerStyle={styles.list}>
              {tab === 'commander' && (
                <>
                  {own.map((c) => (
                    <TaxCard
                      key={c.id}
                      commander={c}
                      casts={player.casts[c.id] ?? 0}
                      width={own.length > 1 ? half.width : columns(1).width}
                      onCast={(amount) => onCast(c.id, amount)}
                    />
                  ))}
                  <Heading title="Damage taken from" note="Lowers life too. Hold to go by 5." />
                  {sources.map((c) => (
                    <CountCard
                      key={c.id}
                      width={card.width}
                      color={playerColors[c.color]}
                      name={
                        (c.owner === index ? 'Your own' : c.ownerName) +
                        (c.ordinal && c.owner === index ? ` (${c.ordinal})` : '')
                      }
                      tag={c.owner !== index ? c.ordinal : null}
                      what={`damage from ${c.label}`}
                      value={player.commanderDamage[c.id] ?? 0}
                      limit={LETHAL_COMMANDER_DAMAGE}
                      onStep={(amount) => onDamage(c.id, amount)}
                    />
                  ))}
                </>
              )}

              {tab === 'other' && (
                <>
                  <Heading title="Counters" note="Hold to go by 5." />
                  {(Object.keys(counters) as Counter[]).map((key) => (
                    <CountCard
                      key={key}
                      width={half.width}
                      color={colors.surface}
                      name={`${counters[key].icon}  ${counters[key].name}`}
                      what={counters[key].name.toLowerCase()}
                      value={player.counters[key] ?? 0}
                      limit={key === 'poison' ? LETHAL_POISON : undefined}
                      onStep={(amount) => onCounter(key, amount)}
                    />
                  ))}
                  <Heading title="Held by one player" />
                  {(Object.keys(badges) as Badge[]).map((key) => {
                    const holder = holders[key];
                    return (
                      <BadgeCard
                        key={key}
                        badge={key}
                        width={half.width}
                        held={holder === index}
                        holder={holder === null ? null : players[holder].name}
                        onPress={() => onBadge(key, holder === index ? null : index)}
                      />
                    );
                  })}
                </>
              )}
            </ScrollView>
          </View>
        );
      }}
    </Rotated>
  );
}

function Heading({ title, note }: { title: string; note?: string }) {
  return (
    <View style={styles.headingRow}>
      <Text accessibilityRole="header" maxFontSizeMultiplier={1.2} style={styles.heading}>
        {title}
      </Text>
      <Text maxFontSizeMultiplier={1.2} style={styles.note}>
        {note}
      </Text>
    </View>
  );
}

type RoundButtonProps = {
  sign: 1 | -1;
  what: string;
  disabled?: boolean;
  onStep: (amount: number) => void;
};

/** Tap for 1, hold to go by 5. */
function RoundButton({ sign, what, disabled, onStep }: RoundButtonProps) {
  const hold = useHold(() => onStep(sign * HOLD_STEP), disabled);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${sign > 0 ? 'Add' : 'Remove'} 1 ${what}`}
      accessibilityHint={`Hold to go by ${HOLD_STEP}`}
      disabled={disabled}
      hitSlop={6}
      onPress={() => onStep(sign)}
      {...hold}
      style={({ pressed }) => [
        styles.round,
        pressed && styles.roundPressed,
        disabled && styles.disabled,
      ]}
    >
      <Text allowFontScaling={false} style={styles.roundText}>
        {sign > 0 ? '+' : '−'}
      </Text>
    </Pressable>
  );
}

type CountCardProps = {
  width: number;
  color: string;
  name: string;
  tag?: ReactNode;
  what: string;
  value: number;
  /** Total at which the player loses, shown as a bar. */
  limit?: number;
  onStep: (amount: number) => void;
};

function CountCard({ width, color, name, tag, what, value, limit, onStep }: CountCardProps) {
  const lethal = limit !== undefined && value >= limit;
  const close = limit !== undefined && isClose(value, limit);
  return (
    <View style={[styles.card, { width, backgroundColor: color }, lethal && styles.cardLethal]}>
      <View style={styles.cardTop}>
        <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={styles.cardName}>
          {name}
        </Text>
        {tag && (
          <Text maxFontSizeMultiplier={1.2} style={styles.tag}>
            {tag}
          </Text>
        )}
      </View>
      <View style={styles.stepper}>
        <RoundButton sign={-1} what={what} disabled={value === 0} onStep={onStep} />
        <Text
          allowFontScaling={false}
          accessibilityLabel={`${value} ${what}`}
          style={[styles.value, value === 0 && styles.valueZero]}
        >
          {value}
        </Text>
        <RoundButton sign={1} what={what} onStep={onStep} />
      </View>
      {limit !== undefined && (
        <View style={styles.limit}>
          <View style={styles.track}>
            <View
              style={[
                styles.fill,
                { width: `${Math.min(100, (value / limit) * 100)}%` },
                close && styles.fillClose,
              ]}
            />
          </View>
          <Text maxFontSizeMultiplier={1.2} style={[styles.limitText, close && styles.limitClose]}>
            {lethal ? 'Out!' : `${limit - value} left`}
          </Text>
        </View>
      )}
    </View>
  );
}

type TaxCardProps = {
  commander: Commander;
  casts: number;
  width: number;
  onCast: (amount: number) => void;
};

function TaxCard({ commander, casts, width, onCast }: TaxCardProps) {
  const which = commander.ordinal ? `${commander.ordinal} commander` : 'Commander tax';
  return (
    <View style={[styles.card, styles.taxCard, { width }]}>
      <Text
        allowFontScaling={false}
        accessibilityLabel={`${which}: next cast costs ${taxOf(casts)} more`}
        style={[styles.taxValue, casts === 0 && styles.valueZero]}
      >
        +{taxOf(casts)}
      </Text>
      <View style={styles.taxLabel}>
        <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={styles.cardName}>
          {which}
        </Text>
        <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={styles.note}>
          {casts === 0 ? 'Not cast yet' : `Cast ${casts}×`}
        </Text>
      </View>
      {casts > 0 && (
        <RoundButton sign={-1} what={`cast of ${commander.label}`} onStep={() => onCast(-1)} />
      )}
      <Button
        label="Cast"
        primary
        accessibilityLabel={`Add 1 cast of ${commander.label}`}
        onPress={() => onCast(1)}
      />
    </View>
  );
}

type BadgeCardProps = {
  badge: Badge;
  width: number;
  held: boolean;
  holder: string | null;
  onPress: () => void;
};

function BadgeCard({ badge, width, held, holder, onPress }: BadgeCardProps) {
  const { name, icon } = badges[badge];
  let hint = holder === null ? 'Tap to take it' : `${holder} has it. Tap to take it`;
  if (held) hint = 'You have it. Tap to give it up';
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={name}
      accessibilityHint={hint}
      accessibilityState={{ checked: held }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        styles.badge,
        { width },
        held && styles.badgeHeld,
        pressed && styles.badgePressed,
      ]}
    >
      <Text allowFontScaling={false} style={styles.badgeIcon}>
        {icon}
      </Text>
      <View style={styles.taxLabel}>
        <Text maxFontSizeMultiplier={1.2} style={[styles.cardName, held && styles.onAccent]}>
          {name}
        </Text>
        <Text
          numberOfLines={2}
          maxFontSizeMultiplier={1.2}
          style={[styles.note, held && styles.onAccent]}
        >
          {hint}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, padding: PADDING, gap: 10 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  life: {
    minWidth: 56,
    height: 44,
    paddingHorizontal: 10,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lifeText: { color: colors.text, fontSize: 24, fontWeight: '800', fontVariant: ['tabular-nums'] },
  title: { flex: 1, color: colors.text, fontSize: 18, fontWeight: '700' },

  tabs: { flexDirection: 'row', padding: 4, borderRadius: 12, backgroundColor: colors.surface },
  tabsWide: { width: 280 },
  tab: {
    flex: 1,
    minHeight: 40,
    paddingHorizontal: 8,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabSelected: { backgroundColor: colors.surfaceRaised },
  tabText: { color: colors.textMuted, fontSize: 15, fontWeight: '600' },
  tabTextSelected: { color: colors.text },

  list: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  headingRow: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    columnGap: 8,
    marginTop: 4,
  },
  heading: { color: colors.text, fontSize: 16, fontWeight: '700' },
  note: { color: colors.textMuted, fontSize: 14 },

  card: {
    padding: 10,
    gap: 6,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  cardLethal: { borderColor: colors.danger },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cardName: { flexShrink: 1, color: colors.text, fontSize: 16, fontWeight: '600' },
  tag: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
    paddingHorizontal: 6,
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: 'rgba(0,0,0,0.38)',
  },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  value: { color: colors.text, fontSize: 32, fontWeight: '800', fontVariant: ['tabular-nums'] },
  valueZero: { opacity: 0.6 },
  round: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.38)',
  },
  roundPressed: { backgroundColor: 'rgba(255,255,255,0.25)' },
  roundText: { color: colors.text, fontSize: 28, lineHeight: 32, fontWeight: '500' },
  disabled: { opacity: 0.35 },
  limit: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  track: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    backgroundColor: 'rgba(0,0,0,0.38)',
  },
  fill: { height: 6, borderRadius: 3, backgroundColor: colors.text },
  fillClose: { backgroundColor: colors.danger },
  limitText: { color: colors.text, fontSize: 13, fontWeight: '600' },
  limitClose: {
    paddingHorizontal: 6,
    borderRadius: 6,
    overflow: 'hidden',
    color: colors.onDanger,
    backgroundColor: colors.danger,
  },

  taxCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 68,
    backgroundColor: colors.surface,
  },
  taxValue: {
    minWidth: 52,
    color: colors.accent,
    fontSize: 32,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  taxLabel: { flex: 1 },

  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 68,
    backgroundColor: colors.surface,
  },
  badgeHeld: { backgroundColor: colors.accent },
  badgePressed: { opacity: 0.75 },
  badgeIcon: { fontSize: 30 },
  onAccent: { color: colors.onAccent },
});
