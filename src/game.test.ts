import { Action, commandersOf, defeatOf, Game, reducer, restoreTable, taxOf, winnerOf } from './game';

const setup = (count: number, partners: number[] = []) =>
  Array.from({ length: count }, (_, i) => ({ name: `P${i + 1}`, hasPartner: partners.includes(i) }));

const play = (count: number, actions: Action[], partners: number[] = []): Game =>
  actions.reduce(reducer, reducer(null, { type: 'start', setup: setup(count, partners) }))!;

const hit = (player: number, commander: string, amount: number): Action => ({
  type: 'commanderDamage', player, commander, amount,
});
const life = (player: number, amount: number): Action => ({ type: 'life', player, amount });
const defeat = (game: Game, i: number) => defeatOf(game.players[i], commandersOf(game.players));

test.each([2, 3, 4, 5, 6])('%i players start at 40 life', (count) => {
  const { players } = play(count, []);
  expect(players.map((p) => p.life)).toEqual(Array(count).fill(40));
});

test.each([0, 1, 7])('rejects %i players', (count) => {
  expect(() => play(count, [])).toThrow();
});

test('life changes only affect the chosen player', () => {
  const { players } = play(3, [life(1, 5), life(1, -1)]);
  expect(players.map((p) => p.life)).toEqual([40, 44, 40]);
});

test('0 life is a loss, and regaining life corrects it', () => {
  expect(defeat(play(2, [life(0, -39)]), 0)).toBeNull();
  expect(defeat(play(2, [life(0, -40)]), 0)).toEqual({ reason: 'life' });
  expect(defeat(play(2, [life(0, -40), life(0, 1)]), 0)).toBeNull();
});

test('commander damage also reduces life', () => {
  const { players } = play(2, [hit(0, '1:0', 7)]);
  expect(players[0].life).toBe(33);
  expect(players[0].commanderDamage).toEqual({ '1:0': 7 });
});

test('21 from one commander is lethal whatever the life total; 20 is not', () => {
  expect(defeat(play(2, [life(0, 100), hit(0, '1:0', 20)]), 0)).toBeNull();
  expect(defeat(play(2, [life(0, 100), hit(0, '1:0', 20), hit(0, '1:0', 1)]), 0)).toMatchObject({
    reason: 'commander', commander: { id: '1:0' },
  });
});

test('damage from different commanders is not added together', () => {
  const game = play(3, [life(0, 20), hit(0, '1:0', 15), hit(0, '2:0', 15)]);
  expect(game.players[0].life).toBe(30);
  expect(defeat(game, 0)).toBeNull();
});

test('partners are tracked separately', () => {
  const game = play(2, [life(0, 20), hit(0, '1:0', 15), hit(0, '1:1', 15)], [1]);
  expect(commandersOf(game.players).map((c) => c.id)).toEqual(['0:0', '1:0', '1:1']);
  expect(defeat(game, 0)).toBeNull();
});

test('gaining life does not lower commander damage', () => {
  const game = play(2, [hit(0, '1:0', 10), life(0, 10)]);
  expect(game.players[0]).toMatchObject({ life: 40, commanderDamage: { '1:0': 10 } });
});

test('a player can lose to their own stolen commander', () => {
  expect(defeat(play(2, [hit(0, '0:0', 21)]), 0)?.reason).toBe('commander');
});

test('removing commander damage restores life and stops at zero', () => {
  const game = play(2, [hit(0, '1:0', 3), hit(0, '1:0', -5)]);
  expect(game.players[0]).toMatchObject({ life: 40, commanderDamage: { '1:0': 0 } });
});

test('undo reverses commander damage and restart', () => {
  const hitThenRestart: Action[] = [hit(0, '1:0', 5), { type: 'restart' }];
  expect(play(2, hitThenRestart).players[0].life).toBe(40);
  expect(play(2, [...hitThenRestart, { type: 'undo' }]).players[0].life).toBe(35);
  const back = play(2, [...hitThenRestart, { type: 'undo' }, { type: 'undo' }, { type: 'undo' }]);
  expect(back.players[0]).toMatchObject({ life: 40, commanderDamage: {} });
});

test('the winner is the last player standing', () => {
  expect(winnerOf(play(3, [life(0, -40)]).players)).toBeNull();
  expect(winnerOf(play(3, [life(0, -40), hit(2, '1:0', 21)]).players)).toBe(1);
});

const poison = (player: number, amount: number): Action => ({
  type: 'counter', player, counter: 'poison', amount,
});

test('10 poison is lethal, 9 is not, and other counters never are', () => {
  expect(defeat(play(2, [poison(0, 9)]), 0)).toBeNull();
  expect(defeat(play(2, [poison(0, 9), poison(0, 1)]), 0)).toEqual({ reason: 'poison' });
  expect(defeat(play(2, [{ type: 'counter', player: 0, counter: 'energy', amount: 50 }]), 0)).toBeNull();
});

test('counters stop at zero and leave life alone', () => {
  const { players } = play(2, [poison(0, 2), poison(0, -5)]);
  expect(players[0]).toMatchObject({ life: 40, counters: { poison: 0 } });
});

test('commander tax is 2 per cast, separately for each partner', () => {
  const cast = (commander: string): Action => ({ type: 'cast', player: 0, commander, amount: 1 });
  const { casts } = play(2, [cast('0:0'), cast('0:0'), cast('0:1')], [0]).players[0];
  expect([taxOf(0), taxOf(casts['0:0']), taxOf(casts['0:1'])]).toEqual([0, 4, 2]);
});

test('a badge moves between players, and undo and restart cover it', () => {
  const crown = (holder: number | null): Action => ({ type: 'badge', badge: 'monarch', holder });
  expect(play(3, [crown(0), crown(2)]).holders).toEqual({ monarch: 2, initiative: null });
  expect(play(3, [crown(0), crown(2), { type: 'undo' }]).holders.monarch).toBe(0);
  expect(play(3, [crown(0), { type: 'restart' }]).holders.monarch).toBeNull();
  expect(play(3, [crown(0), { type: 'restart' }, { type: 'undo' }]).holders.monarch).toBe(0);
});

test('games saved by the first release still load', () => {
  const old = [
    { name: 'A', hasPartner: false, life: 31, commanderDamage: { '1:0': 9 } },
    { name: 'B', hasPartner: true, life: 40, commanderDamage: {} },
  ];
  const table = restoreTable(old as never);
  expect(table.players[0]).toEqual({ ...old[0], casts: {}, counters: {} });
  expect(table.holders).toEqual({ monarch: null, initiative: null });
  expect(restoreTable(JSON.parse(JSON.stringify(table)))).toEqual(table);
});
