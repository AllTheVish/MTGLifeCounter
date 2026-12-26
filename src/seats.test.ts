import { aroundTable, seatGroups } from './seats';

describe.each([true, false])('landscape: %s', (landscape) => {
  test.each([2, 3, 4, 5, 6])('seats each of %i players once, in order', (count) => {
    const seats = seatGroups(count, landscape).flat();
    expect(seats.map((s) => s.player)).toEqual(Array.from({ length: count }, (_, i) => i));
  });
});

test('landscape pairs face the top and bottom edges, and an odd player the right', () => {
  expect(seatGroups(3, true).map((g) => g.map((s) => s.angle))).toEqual([[180, 0], [-90]]);
});

test('going around the table visits neighbors in turn', () => {
  expect(aroundTable(seatGroups(2, false))).toEqual([0, 1]);
  expect(aroundTable(seatGroups(4, false))).toEqual([0, 2, 3, 1]);
  expect(aroundTable(seatGroups(5, true))).toEqual([0, 2, 4, 3, 1]);
});
