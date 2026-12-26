import { Fragment, useEffect, useRef, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useUpdateReady } from '../appUpdate';
import {
  Action,
  BURST_MS,
  commandersOf,
  defeatOf,
  describeStep,
  Game,
  isUntouched,
  outcomeOf,
} from '../game';
import { aroundTable, seatGroups } from '../seats';
import { colors } from '../theme';
import { useFirstPlayer } from '../useFirstPlayer';
import { useStayAwake } from '../useStayAwake';
import { Button } from './Button';
import { CountersSheet } from './CountersSheet';
import { EndCard } from './EndCard';
import { PlayerPanel } from './PlayerPanel';
import { UpdateNotice } from './UpdateNotice';

type Overlay = { kind: 'menu' } | { kind: 'counters'; player: number } | null;

type Props = {
  game: Game;
  dispatch: (action: Action) => void;
  onNewGame: () => void;
  onEditPlayers: () => void;
};

/** A message that goes away by itself. */
function useToast() {
  const [toast, setToast] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const show = (message: string) => {
    clearTimeout(timer.current);
    setToast(message);
    timer.current = setTimeout(() => setToast(null), 2500);
  };
  return [toast, show] as const;
}

export function GameScreen({ game, dispatch, onNewGame, onEditPlayers }: Props) {
  const [overlay, setOverlay] = useState<Overlay>(null);
  const { players, holders, past } = game;
  useStayAwake(players);
  const { width, height } = useWindowDimensions();
  const landscape = width > height;
  const groups = seatGroups(players.length, landscape);
  const commanders = commandersOf(players);
  const outcome = outcomeOf(players);
  const winner = outcome?.winner ?? null;
  const updateReady = useUpdateReady();
  const { spotlight, pick, clear } = useFirstPlayer();
  const [toast, showToast] = useToast();
  // Changing this remounts the tiles, so a restart does not show as "+12" on each of them.
  const [round, setRound] = useState(0);
  const close = () => setOverlay(null);
  const angleOf = (player: number) => groups.flat().find((seat) => seat.player === player)!.angle;

  const restart = () => {
    dispatch({ type: 'restart' });
    setRound(round + 1);
  };
  const undo = () => {
    const step = past.at(-1);
    if (!step) return;
    dispatch({ type: 'undo' });
    if (step.change.type === 'restart') setRound(round + 1);
    showToast(`Undid ${describeStep(step)}`);
  };

  // The result appears once the taps stop, so it never lands under a finger mid-count.
  const [settled, setSettled] = useState<Game['players'] | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const over = outcome !== null;
  if (!over && dismissed) setDismissed(false);
  useEffect(() => {
    if (!over) return;
    const timer = setTimeout(() => setSettled(players), BURST_MS);
    return () => clearTimeout(timer);
  }, [over, players]);
  const showResult = over && !dismissed && settled === players;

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
    return (
      <CountersSheet
        players={players}
        index={player}
        angle={angleOf(player)}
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
        {updateReady && <UpdateNotice note="Keeps this game, but not its undo history." />}
        <Button label="Resume" primary onPress={close} />
        <Button
          label="Choose first player"
          onPress={() => {
            close();
            pick(aroundTable(groups));
          }}
        />
        <Button label="Edit names and colors" onPress={onEditPlayers} />
        <Button
          label="Restart with same players"
          onPress={() => {
            restart();
            close();
          }}
        />
        <Button label="New game" onPress={onNewGame} />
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
              <Button label="Undo" disabled={past.length === 0} onPress={undo} style={styles.tool} />
              <Button
                label="Menu"
                accessibilityLabel={updateReady ? 'Menu, update ready' : 'Menu'}
                primary={updateReady}
                onPress={() => setOverlay({ kind: 'menu' })}
                style={styles.tool}
              />
              {isUntouched(game) && (
                <Button
                  label="🎲 1st"
                  accessibilityLabel="Choose first player"
                  onPress={() => pick(aroundTable(groups))}
                  style={styles.tool}
                />
              )}
              {toast && (
                <View style={[styles.toastArea, landscape && styles.toastAreaLandscape]}>
                  <Text
                    accessibilityLiveRegion="polite"
                    maxFontSizeMultiplier={1.2}
                    numberOfLines={2}
                    style={styles.toast}
                  >
                    {toast}
                  </Text>
                </View>
              )}
            </View>
          )}
          <View style={[styles.group, landscape && styles.groupLandscape]}>
            {group.map((seat) => (
              <PlayerPanel
                key={`${round}:${seat.player}`}
                player={players[seat.player]}
                index={seat.player}
                angle={seat.angle}
                commanders={commanders}
                defeat={defeatOf(players[seat.player], commanders)}
                isWinner={winner === seat.player}
                spotlight={
                  spotlight
                    ? spotlight.player !== seat.player
                      ? 'dimmed'
                      : spotlight.chosen
                        ? 'chosen'
                        : 'lit'
                    : undefined
                }
                onLife={(amount) => dispatch({ type: 'life', player: seat.player, amount })}
                holders={holders}
                onOpenCounters={() => setOverlay({ kind: 'counters', player: seat.player })}
              />
            ))}
          </View>
        </Fragment>
      ))}
      {spotlight && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Continue"
          onPress={clear}
          style={[StyleSheet.absoluteFill, styles.cover]}
        />
      )}
      {showResult && !spotlight && (
        <EndCard
          winner={winner === null ? null : players[winner]}
          angle={winner === null ? 0 : angleOf(winner)}
          onPlayAgain={restart}
          onUndo={past.length > 0 ? undo : undefined}
          onClose={() => setDismissed(true)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  table: { flex: 1, padding: 6, gap: 6 },
  tableLandscape: { flexDirection: 'row' },
  group: { flex: 1, flexDirection: 'row', gap: 6 },
  groupLandscape: { flexDirection: 'column' },
  // Above the tiles, so the message can hang over them.
  bar: { flexDirection: 'row', justifyContent: 'center', gap: 12, zIndex: 1 },
  barLandscape: { flexDirection: 'column', width: 84 },
  cover: { zIndex: 2 },
  tool: { paddingHorizontal: 12, minWidth: 80 },
  toastArea: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    marginTop: 8,
    alignItems: 'center',
    pointerEvents: 'none',
  },
  toastAreaLandscape: { top: 0, left: -110, right: -110 },
  toast: {
    maxWidth: 300,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    overflow: 'hidden',
    color: colors.background,
    backgroundColor: colors.text,
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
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
