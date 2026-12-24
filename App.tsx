import { StatusBar } from 'expo-status-bar';
import { useEffect, useReducer, useState } from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { GameScreen } from './src/components/GameScreen';
import { SetupScreen } from './src/components/SetupScreen';
import { reducer } from './src/game';
import { loadTable, saveTable } from './src/storage';
import { colors } from './src/theme';

export default function App() {
  const [game, dispatch] = useReducer(reducer, null);
  const [ready, setReady] = useState(false);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    loadTable().then((table) => {
      if (table) dispatch({ type: 'load', table });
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
          (game && !editing ? (
            <GameScreen game={game} dispatch={dispatch} onNewGame={() => setEditing(true)} />
          ) : (
            <SetupScreen
              previous={game?.players ?? null}
              onStart={(setup) => {
                dispatch({ type: 'start', setup });
                setEditing(false);
              }}
              onCancel={game ? () => setEditing(false) : undefined}
            />
          ))}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({ app: { flex: 1, backgroundColor: colors.background } });
