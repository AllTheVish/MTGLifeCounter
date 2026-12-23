import AsyncStorage from '@react-native-async-storage/async-storage';
import { Player } from './game';

// Bump the version if the shape of Player changes.
// All GitHub Pages sites of one account share storage, so the key names the app.
const KEY = 'mtg-life-counter.game.v1';

export async function loadPlayers(): Promise<Player[] | null> {
  try {
    const saved = await AsyncStorage.getItem(KEY);
    return saved ? (JSON.parse(saved) as Player[]) : null;
  } catch (error) {
    console.warn('Could not load the saved game', error);
    return null;
  }
}

export async function savePlayers(players: Player[]): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(players));
  } catch (error) {
    console.warn('Could not save the game', error);
  }
}
