/**
 * Commander rules engine. Pure functions only, no React.
 *
 * Rules covered (Comprehensive Rules):
 *  - 903.7:   players start at 40 life.
 *  - 704.5a:  a player with 0 or less life loses.
 *  - 903.10a: a player dealt 21 or more combat damage by the same commander
 *             over the game loses. Each commander is counted separately, so
 *             partners never add together, and gaining life never lowers it.
 *
 * A player can be hit by their own commander (if someone steals it), so every
 * commander at the table is a possible source, including the player's own.
 */
export const STARTING_LIFE = 40;
export const LETHAL_COMMANDER_DAMAGE = 21;
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 6;
const MAX_UNDO = 200;

export type PlayerSetup = { name: string; hasPartner: boolean };

export type Player = PlayerSetup & {
  life: number;
  /** Combat damage taken so far, keyed by commander id. */
  commanderDamage: Record<string, number>;
};

export type Commander = {
  id: string;
  owner: number;
  ownerName: string;
  /** Which of two partners this is, or null when the owner has just one. */
  ordinal: '1st' | '2nd' | null;
  label: string;
};

export type Game = { players: Player[]; past: Player[][] };

export type Action =
  | { type: 'start'; setup: PlayerSetup[] }
  | { type: 'load'; players: Player[] }
  | { type: 'life'; player: number; amount: number }
  | { type: 'commanderDamage'; player: number; commander: string; amount: number }
  | { type: 'restart' }
  | { type: 'undo' };

export type Defeat = { reason: 'life' } | { reason: 'commander'; commander: Commander };

const freshPlayer = ({ name, hasPartner }: PlayerSetup): Player => ({
  name,
  hasPartner,
  life: STARTING_LIFE,
  commanderDamage: {},
});

export function reducer(game: Game | null, action: Action): Game | null {
  if (action.type === 'start') {
    const count = action.setup.length;
    if (count < MIN_PLAYERS || count > MAX_PLAYERS) {
      throw new Error(`Commander needs ${MIN_PLAYERS}-${MAX_PLAYERS} players, got ${count}`);
    }
    return { players: action.setup.map(freshPlayer), past: [] };
  }
  if (action.type === 'load') return { players: action.players, past: [] };
  if (!game) return game;

  const commit = (players: Player[]): Game => ({
    players,
    past: [...game.past, game.players].slice(-MAX_UNDO),
  });
  const updatePlayer = (index: number, change: (p: Player) => Player) =>
    commit(game.players.map((p, i) => (i === index ? change(p) : p)));

  switch (action.type) {
    case 'life':
      return updatePlayer(action.player, (p) => ({ ...p, life: p.life + action.amount }));
    case 'commanderDamage': {
      const before = game.players[action.player].commanderDamage[action.commander] ?? 0;
      const after = Math.max(0, before + action.amount);
      if (after === before) return game;
      // Commander damage is ordinary damage too, so life moves with it.
      return updatePlayer(action.player, (p) => ({
        ...p,
        life: p.life - (after - before),
        commanderDamage: { ...p.commanderDamage, [action.commander]: after },
      }));
    }
    case 'restart':
      return commit(game.players.map(freshPlayer));
    case 'undo':
      if (game.past.length === 0) return game;
      return { players: game.past[game.past.length - 1], past: game.past.slice(0, -1) };
  }
}

/** Every commander at the table. Partners are separate entries. */
export function commandersOf(players: Player[]): Commander[] {
  return players.flatMap((p, owner) => {
    const ordinals = p.hasPartner ? (['1st', '2nd'] as const) : [null];
    return ordinals.map((ordinal, i) => ({
      id: `${owner}:${i}`,
      owner,
      ownerName: p.name,
      ordinal,
      label: ordinal ? `${p.name} (${ordinal})` : p.name,
    }));
  });
}

/**
 * Derived from the totals rather than stored, so correcting a mis-tap brings
 * the player straight back.
 */
export function defeatOf(player: Player, commanders: Commander[]): Defeat | null {
  const commander = commanders.find(
    (c) => (player.commanderDamage[c.id] ?? 0) >= LETHAL_COMMANDER_DAMAGE,
  );
  if (commander) return { reason: 'commander', commander };
  return player.life <= 0 ? { reason: 'life' } : null;
}

/** Index of the last player standing, or null while the game is still going. */
export function winnerOf(players: Player[]): number | null {
  const commanders = commandersOf(players);
  const alive = players.flatMap((p, i) => (defeatOf(p, commanders) ? [] : [i]));
  return alive.length === 1 ? alive[0] : null;
}
