/**
 * Commander rules engine. Pure functions only, no React.
 *
 * Rules covered (Comprehensive Rules):
 *  - 903.7:   players start at 40 life.
 *  - 704.5a:  a player with 0 or less life loses.
 *  - 903.10a: a player dealt 21 or more combat damage by the same commander
 *             over the game loses. Each commander is counted separately, so
 *             partners never add together, and gaining life never lowers it.
 *  - 704.5c:  a player with 10 or more poison counters loses.
 *  - 903.8:   each cast from the command zone makes the next one cost 2 more,
 *             counted separately for each partner.
 *
 * A player can be hit by their own commander (if someone steals it), so every
 * commander at the table is a possible source, including the player's own.
 */
export const STARTING_LIFE = 40;
export const LETHAL_COMMANDER_DAMAGE = 21;
export const LETHAL_POISON = 10;
const TAX_PER_CAST = 2;
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 6;
const MAX_UNDO = 200;

export type PlayerSetup = { name: string; hasPartner: boolean };

export type Counter = 'poison' | 'rad' | 'energy' | 'experience';
/** Held by at most one player at a time. */
export type Badge = 'monarch' | 'initiative';

export type Player = PlayerSetup & {
  life: number;
  /** Combat damage taken so far, keyed by commander id. */
  commanderDamage: Record<string, number>;
  /** Times this player's own commanders were cast from the command zone, by commander id. */
  casts: Record<string, number>;
  counters: Partial<Record<Counter, number>>;
};

export type Commander = {
  id: string;
  owner: number;
  ownerName: string;
  /** Which of two partners this is, or null when the owner has just one. */
  ordinal: '1st' | '2nd' | null;
  label: string;
};

/** Everything about a game that is saved and that undo restores. */
export type Table = {
  players: Player[];
  /** Index of the player holding each badge. */
  holders: Record<Badge, number | null>;
};

export type Game = Table & { past: Table[] };

export type Action =
  | { type: 'start'; setup: PlayerSetup[] }
  | { type: 'load'; table: Table }
  | { type: 'life'; player: number; amount: number }
  | { type: 'commanderDamage'; player: number; commander: string; amount: number }
  | { type: 'cast'; player: number; commander: string; amount: number }
  | { type: 'counter'; player: number; counter: Counter; amount: number }
  | { type: 'badge'; badge: Badge; holder: number | null }
  | { type: 'restart' }
  | { type: 'undo' };

export type Defeat =
  | { reason: 'life' }
  | { reason: 'poison' }
  | { reason: 'commander'; commander: Commander };

const freshPlayer = ({ name, hasPartner }: PlayerSetup): Player => ({
  name,
  hasPartner,
  life: STARTING_LIFE,
  commanderDamage: {},
  casts: {},
  counters: {},
});

const freshTable = (setup: PlayerSetup[]): Table => ({
  players: setup.map(freshPlayer),
  holders: { monarch: null, initiative: null },
});

/**
 * Reads a saved game. The first release saved only the list of players, without
 * casts or counters, so anything missing is filled in.
 */
export function restoreTable(saved: Player[] | Table): Table {
  const { players, holders } = Array.isArray(saved) ? { players: saved, holders: {} } : saved;
  const fresh = freshTable(players);
  return {
    players: players.map((p, i) => ({ ...fresh.players[i], ...p })),
    holders: { ...fresh.holders, ...holders },
  };
}

export function reducer(game: Game | null, action: Action): Game | null {
  if (action.type === 'start') {
    const count = action.setup.length;
    if (count < MIN_PLAYERS || count > MAX_PLAYERS) {
      throw new Error(`Commander needs ${MIN_PLAYERS}-${MAX_PLAYERS} players, got ${count}`);
    }
    return { ...freshTable(action.setup), past: [] };
  }
  if (action.type === 'load') return { ...action.table, past: [] };
  if (!game) return game;

  const { past, ...table } = game;
  const commit = (change: Partial<Table>): Game => ({
    ...table,
    ...change,
    past: [...past, table].slice(-MAX_UNDO),
  });
  const updatePlayer = (index: number, change: (p: Player) => Player) =>
    commit({ players: game.players.map((p, i) => (i === index ? change(p) : p)) });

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
    case 'cast': {
      const before = game.players[action.player].casts[action.commander] ?? 0;
      const after = Math.max(0, before + action.amount);
      if (after === before) return game;
      return updatePlayer(action.player, (p) => ({
        ...p,
        casts: { ...p.casts, [action.commander]: after },
      }));
    }
    case 'counter': {
      const before = game.players[action.player].counters[action.counter] ?? 0;
      const after = Math.max(0, before + action.amount);
      if (after === before) return game;
      return updatePlayer(action.player, (p) => ({
        ...p,
        counters: { ...p.counters, [action.counter]: after },
      }));
    }
    case 'badge':
      return commit({ holders: { ...game.holders, [action.badge]: action.holder } });
    case 'restart':
      return commit(freshTable(game.players));
    case 'undo':
      if (past.length === 0) return game;
      return { ...past[past.length - 1], past: past.slice(0, -1) };
  }
}

/** Extra mana the next cast from the command zone costs. */
export const taxOf = (casts: number) => casts * TAX_PER_CAST;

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
  if ((player.counters.poison ?? 0) >= LETHAL_POISON) return { reason: 'poison' };
  return player.life <= 0 ? { reason: 'life' } : null;
}

/** Index of the last player standing, or null while the game is still going. */
export function winnerOf(players: Player[]): number | null {
  const commanders = commandersOf(players);
  const alive = players.flatMap((p, i) => (defeatOf(p, commanders) ? [] : [i]));
  return alive.length === 1 ? alive[0] : null;
}
