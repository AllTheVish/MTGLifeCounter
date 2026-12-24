import { Fragment, useEffect, useState } from 'react';
import { BackHandler, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Action, commandersOf, defeatOf, Game, winnerOf } from '../game';
import { seatGroups } from '../seats';
import { colors } from '../theme';
import { useStayAwake } from '../useStayAwake';
import { Button } from './Button';
import { CountersSheet } from './CountersSheet';
import { PlayerPanel } from './PlayerPanel';

type Overlay = { kind: 'menu' } | { kind: 'counters'; player: number } | null;

type Props = { game: Game; dispatch: (action: Action) => void; onNewGame: () => void };

export function GameScreen({ game, dispatch, onNewGame }: Props) {
  const [overlay, setOverlay] = useState<Overlay>(null);
  const { players, holders, past } = game;
  useStayAwake(players);
  const { width, height } = useWindowDimensions();
  const landscape = width > height;
  const groups = seatGroups(players.length, landscape);
  const commanders = commandersOf(players);
  const winner = winnerOf(players);
  const close = () => setOverlay(null);

  // Android back closes whatever is open instead of leaving the app.
  useEffect(() => {
    if (!overlay) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setOverlay(null);
      return true;
    });
    return () => subscription.remove();
  }, [overlay]);

  if (overlay?.kind === 'counters') {
    const { player } = overlay;
    const angle = groups.flat().find((seat) => seat.player === player)!.angle;
    return (
      <CountersSheet
        players={players}
        index={player}
        angle={angle}
        commanders={commanders}
        onDamage={(commander, amount) =>
          dispatch({ type: 'commanderDamage', player, commander, amount })
        }
        holders={holders}
        onCast={(commander, amount) => dispatch({ type: 'cast', player, commander, amount })}
        onCounter={(counter, amount) => dispatch({ type: 'counter', player, counter, amount })}
        onBadge={(badge, holder) => dispatch({ type: 'badge', badge, holder })}
        onClose={close}
      />
    );
  }

  if (overlay?.kind === 'menu') {
    return (
      <ScrollView contentContainerStyle={styles.menu}>
        <Text style={styles.menuTitle}>Game menu</Text>
        <Button label="Resume" primary onPress={close} />
        <Button
          label="Restart with same players"
          onPress={() => {
            dispatch({ type: 'restart' });
            close();
          }}
        />
        <Button label="Change players" onPress={onNewGame} />
        <Text style={styles.menuHint}>
          Restarted by mistake? Undo brings the old totals back.
        </Text>
      </ScrollView>
    );
  }

  return (
    <View style={[styles.table, landscape && styles.tableLandscape]}>
      {groups.map((group, groupIndex) => (
        <Fragment key={groupIndex}>
          {groupIndex === 1 && (
            <View style={[styles.bar, landscape && styles.barLandscape]}>
              <Button
                label="Undo"
                disabled={past.length === 0}
                onPress={() => dispatch({ type: 'undo' })}
              />
              <Button label="Menu" onPress={() => setOverlay({ kind: 'menu' })} />
            </View>
          )}
          <View style={[styles.group, landscape && styles.groupLandscape]}>
            {group.map((seat) => (
              <PlayerPanel
                key={seat.player}
                player={players[seat.player]}
                index={seat.player}
                angle={seat.angle}
                commanders={commanders}
                defeat={defeatOf(players[seat.player], commanders)}
                isWinner={winner === seat.player}
                onLife={(amount) => dispatch({ type: 'life', player: seat.player, amount })}
                holders={holders}
                onOpenCounters={() => setOverlay({ kind: 'counters', player: seat.player })}
              />
            ))}
          </View>
        </Fragment>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  table: { flex: 1, padding: 6, gap: 6 },
  tableLandscape: { flexDirection: 'row' },
  group: { flex: 1, flexDirection: 'row', gap: 6 },
  groupLandscape: { flexDirection: 'column' },
  bar: { flexDirection: 'row', justifyContent: 'center', gap: 12 },
  barLandscape: { flexDirection: 'column' },
  menu: {
    flexGrow: 1,
    justifyContent: 'center',
    alignSelf: 'center',
    width: '100%',
    maxWidth: 420,
    padding: 24,
    gap: 12,
  },
  menuTitle: { color: colors.text, fontSize: 24, fontWeight: '700', marginBottom: 8 },
  menuHint: { color: colors.textMuted, fontSize: 14, textAlign: 'center' },
});
