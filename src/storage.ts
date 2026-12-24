import AsyncStorage from '@react-native-async-storage/async-storage';
import { restoreTable, Table } from './game';

// If the saved shape changes, teach restoreTable to read the older ones.
// All GitHub Pages sites of one account share storage, so the key names the app.
const KEY = 'mtg-life-counter.game.v1';

export async function loadTable(): Promise<Table | null> {
  try {
    const saved = await AsyncStorage.getItem(KEY);
    return saved ? restoreTable(JSON.parse(saved)) : null;
  } catch (error) {
    console.warn('Could not load the saved game', error);
    return null;
  }
}

export async function saveTable(table: Table): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(table));
  } catch (error) {
    console.warn('Could not save the game', error);
  }
}
