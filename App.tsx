import { StatusBar } from 'expo-status-bar';
import { useEffect, useReducer, useState } from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { GameScreen } from './src/components/GameScreen';
import { SetupScreen } from './src/components/SetupScreen';
import { Action, Game, reducer } from './src/game';
import { loadTable, saveTable } from './src/storage';
import { colors } from './src/theme';

type Timed = { action: Action; at: number };
const timedReducer = (game: Game | null, { action, at }: Timed) => reducer(game, action, at);

export default function App() {
  const [game, send] = useReducer(timedReducer, null);
  const [ready, setReady] = useState(false);
  /** Which form is open over the game, if any. */
  const [form, setForm] = useState<'new' | 'edit' | null>(null);
  const dispatch = (action: Action) => send({ action, at: Date.now() });

  useEffect(() => {
    loadTable().then((table) => {
      if (table) send({ action: { type: 'load', table }, at: Date.now() });
      setReady(true);
    });
  }, []);

  useEffect(() => {
    if (game) saveTable({ players: game.players, holders: game.holders });
  }, [game]);

  return (
    <SafeAreaProvider style={styles.app}>
      <StatusBar style="light" />
      <SafeAreaView style={styles.app}>
        {ready &&
          (game && !form ? (
            <GameScreen
              game={game}
              dispatch={dispatch}
              onNewGame={() => setForm('new')}
              onEditPlayers={() => setForm('edit')}
            />
          ) : (
            <SetupScreen
              previous={game?.players ?? null}
              editing={form === 'edit'}
              onSubmit={(setup) => {
                dispatch({ type: form === 'edit' ? 'edit' : 'start', setup });
                setForm(null);
              }}
              onCancel={game ? () => setForm(null) : undefined}
            />
          ))}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({ app: { flex: 1, backgroundColor: colors.background } });
