/**
 * A crew's leaderboard: most points first, the same points share a place (1, 2, 2, 4). Nobody has a place while they
 * have nothing yet, so a new crew does not crown whoever happens to be on top.
 */
export function standings<T extends { points: number }>(members: T[]): (T & { place: number | null })[] {
  const sorted = [...members].sort((a, b) => b.points - a.points);
  return sorted.map((member) => ({
    ...member,
    place: member.points > 0 ? sorted.findIndex((other) => other.points === member.points) + 1 : null,
  }));
}
