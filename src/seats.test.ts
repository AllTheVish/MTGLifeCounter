import { seatGroups } from './seats';

describe.each([true, false])('landscape: %s', (landscape) => {
  test.each([2, 3, 4, 5, 6])('seats each of %i players once, in order', (count) => {
    const seats = seatGroups(count, landscape).flat();
    expect(seats.map((s) => s.player)).toEqual(Array.from({ length: count }, (_, i) => i));
  });
});

test('landscape pairs face the top and bottom edges, and an odd player the right', () => {
  expect(seatGroups(3, true).map((g) => g.map((s) => s.angle))).toEqual([[180, 0], [-90]]);
});
