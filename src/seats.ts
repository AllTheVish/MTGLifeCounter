export type Angle = 0 | 90 | 180 | -90;
export type Seat = { player: number; angle: Angle };

/** Players in the order they sit around the table. */
export function aroundTable(groups: Seat[][]): number[] {
  const pairs = groups.filter((group) => group.length === 2);
  const ends = groups.filter((group) => group.length === 1);
  return [
    ...pairs.map(([first]) => first),
    ...ends.map(([end]) => end),
    ...pairs.map(([, second]) => second).reverse(),
  ].map((seat) => seat.player);
}

/**
 * Seats around a phone lying flat, in groups of one or two players.
 *
 * Players pair up along the phone's long sides, and an odd player sits at the
 * end. In portrait the groups are rows stacked top to bottom; in landscape they
 * are columns running left to right.
 */
export function seatGroups(count: number, landscape: boolean): Seat[][] {
  if (count === 2) {
    // Two players face each other across the length of the phone.
    return landscape
      ? [[{ player: 0, angle: 90 }], [{ player: 1, angle: -90 }]]
      : [[{ player: 0, angle: 180 }], [{ player: 1, angle: 0 }]];
  }
  const [first, second, end]: Angle[] = landscape ? [180, 0, -90] : [90, -90, 0];
  const groups: Seat[][] = [];
  for (let i = 0; i < count; i += 2) {
    groups.push(
      i + 1 < count
        ? [
            { player: i, angle: first },
            { player: i + 1, angle: second },
          ]
        : [{ player: i, angle: end }],
    );
  }
  return groups;
}
