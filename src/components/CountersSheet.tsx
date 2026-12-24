import { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  Badge,
  Commander,
  Counter,
  LETHAL_COMMANDER_DAMAGE,
  LETHAL_POISON,
  Player,
  taxOf,
} from '../game';
import { Angle } from '../seats';
import { badges, colors, counters, playerColors } from '../theme';
import { Button } from './Button';
import { Rotated } from './Rotated';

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
  const player = players[index];
  const own = commanders.filter((c) => c.owner === index);
  // Opponents first; the player's own commander only matters if it is stolen.
  const sources = [...commanders.filter((c) => c.owner !== index), ...own];

  return (
    <Rotated angle={angle}>
      {({ width }) => {
        const row = [styles.row, width >= 600 && styles.rowHalf];
        return (
          <View style={styles.sheet}>
            <View style={styles.header}>
              <View style={styles.heading}>
                <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={styles.title}>
                  {player.name}
                </Text>
                <Text maxFontSizeMultiplier={1.3} style={styles.note}>
                  {player.life} life
                </Text>
              </View>
              <Button label="Done" primary onPress={onClose} />
            </View>
            <ScrollView contentContainerStyle={styles.list}>
              <Section title="Commander damage taken" note="Also lowers life." />
              {sources.map((c) => {
                const damage = player.commanderDamage[c.id] ?? 0;
                return (
                  <View key={c.id} style={row}>
                    <View style={[styles.stripe, { backgroundColor: playerColors[c.owner] }]} />
                    <Label
                      name={c.owner === index ? 'Your own' : c.ownerName}
                      value={
                        (c.ordinal ? `${c.ordinal}: ` : '') +
                        `${damage} / ${LETHAL_COMMANDER_DAMAGE}`
                      }
                      lethal={damage >= LETHAL_COMMANDER_DAMAGE}
                    />
                    <Steps
                      value={damage}
                      steps={[-1, 1, 5]}
                      what={`damage from ${c.label}`}
                      onStep={(amount) => onDamage(c.id, amount)}
                    />
                  </View>
                );
              })}

              <Section title="Counters" />
              {(Object.keys(counters) as Counter[]).map((key) => {
                const value = player.counters[key] ?? 0;
                const poison = key === 'poison';
                return (
                  <View key={key} style={row}>
                    <Icon>{counters[key].icon}</Icon>
                    <Label
                      name={counters[key].name}
                      value={poison ? `${value} / ${LETHAL_POISON}` : `${value}`}
                      lethal={poison && value >= LETHAL_POISON}
                    />
                    <Steps
                      value={value}
                      steps={[-1, 1, 5]}
                      what={counters[key].name.toLowerCase()}
                      onStep={(amount) => onCounter(key, amount)}
                    />
                  </View>
                );
              })}

              <Section title="Commander tax" note="Tap +1 on each cast from the command zone." />
              {own.map((c) => {
                const casts = player.casts[c.id] ?? 0;
                return (
                  <View key={c.id} style={row}>
                    <View style={[styles.stripe, { backgroundColor: playerColors[index] }]} />
                    <Label
                      name={c.ordinal ? `${c.ordinal} commander` : 'Commander'}
                      value={`Next cast +${taxOf(casts)} (cast ${casts}×)`}
                    />
                    <Steps
                      value={casts}
                      steps={[-1, 1]}
                      what={`cast of ${c.label}`}
                      onStep={(amount) => onCast(c.id, amount)}
                    />
                  </View>
                );
              })}

              <Section title="Held by one player" />
              {(Object.keys(badges) as Badge[]).map((key) => {
                const holder = holders[key];
                const held = holder === index;
                return (
                  <View key={key} style={row}>
                    <Icon>{badges[key].icon}</Icon>
                    <Label
                      name={badges[key].name}
                      value={
                        held ? 'You have it' : holder === null ? 'Nobody' : players[holder].name
                      }
                    />
                    <Button
                      label={held ? 'Remove' : 'Take'}
                      accessibilityLabel={`${held ? 'Remove' : 'Take'} ${badges[key].name.toLowerCase()}`}
                      onPress={() => onBadge(key, held ? null : index)}
                    />
                  </View>
                );
              })}
            </ScrollView>
          </View>
        );
      }}
    </Rotated>
  );
}

function Section({ title, note }: { title: string; note?: string }) {
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={styles.sectionTitle}>
        {title}
      </Text>
      {note && (
        <Text maxFontSizeMultiplier={1.3} style={styles.note}>
          {note}
        </Text>
      )}
    </View>
  );
}

function Icon({ children }: { children: ReactNode }) {
  return (
    <Text aria-hidden allowFontScaling={false} style={styles.icon}>
      {children}
    </Text>
  );
}

function Label({ name, value, lethal }: { name: string; value: string; lethal?: boolean }) {
  return (
    <View style={styles.label}>
      <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={styles.name}>
        {name}
      </Text>
      <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={[styles.value, lethal && styles.lethal]}>
        {value}
      </Text>
    </View>
  );
}

type StepsProps = {
  value: number;
  steps: number[];
  what: string;
  onStep: (amount: number) => void;
};

function Steps({ value, steps, what, onStep }: StepsProps) {
  return steps.map((step) => (
    <Button
      key={step}
      label={step > 0 ? `+${step}` : `−${-step}`}
      disabled={step < 0 && value === 0}
      accessibilityLabel={`${step > 0 ? 'Add' : 'Remove'} ${Math.abs(step)} ${what}`}
      onPress={() => onStep(step)}
      style={styles.step}
    />
  ));
}

const styles = StyleSheet.create({
  sheet: { flex: 1, padding: 12, gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heading: { flex: 1 },
  title: { color: colors.text, fontSize: 18, fontWeight: '700' },
  note: { color: colors.textMuted, fontSize: 14 },
  list: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  section: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    columnGap: 8,
    marginTop: 8,
  },
  sectionTitle: { color: colors.text, fontSize: 16, fontWeight: '700' },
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
  icon: { width: 30, fontSize: 22, textAlign: 'center' },
  label: { flex: 1, paddingLeft: 4 },
  name: { color: colors.text, fontSize: 16, fontWeight: '600' },
  value: { color: colors.textMuted, fontSize: 16, fontVariant: ['tabular-nums'] },
  lethal: { color: colors.danger, fontWeight: '700' },
  step: { paddingHorizontal: 8, minWidth: 48, minHeight: 48 },
});
