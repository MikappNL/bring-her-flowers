import { describe, expect, it } from 'vitest';
import { fanOut, fanRules, type FanPoint } from './fan';

function shownAt(points: FanPoint[], canZoomIn = true) {
  const layout = fanOut(points, canZoomIn);
  const at = new Map(
    points.map((point) => {
      const [dx, dy] = layout.offsets.get(point.id) ?? [0, 0];
      return [point.id, { x: point.x + dx, y: point.y + dy }];
    }),
  );
  return { layout, at };
}

function closest(spots: { x: number; y: number }[]) {
  let min = Infinity;
  for (let i = 0; i < spots.length; i++)
    for (let j = i + 1; j < spots.length; j++) min = Math.min(min, Math.hypot(spots[i].x - spots[j].x, spots[i].y - spots[j].y));
  return min;
}

const sameSpot = (count: number, prefix = 'q'): FanPoint[] =>
  Array.from({ length: count }, (_, i) => ({ id: `${prefix}${i}`, x: 200, y: 300 }));

describe('fanOut', () => {
  it('leaves markers that are far enough apart where they are', () => {
    const { layout } = shownAt([
      { id: 'a', x: 0, y: 0 },
      { id: 'b', x: 100, y: 0 },
    ]);
    expect(layout.offsets.size).toBe(0);
    expect(layout.piles).toEqual([]);
  });

  it('puts two markers on the same spot side by side, each pointing at it', () => {
    const { layout, at } = shownAt(sameSpot(2));
    expect(closest([...at.values()])).toBeGreaterThanOrEqual(fanRules.spacing - 0.01);
    expect(at.get('q0')!.y).toBeCloseTo(at.get('q1')!.y);
    expect(at.get('q0')!.x + at.get('q1')!.x).toBeCloseTo(400);
    expect([...layout.turns.values()].sort((x, y) => x - y)).toEqual([-90, 90]);
  });

  it.each([3, 5, 8])('opens %i markers as a flower: a ring round the spot, every pin pointing at it', (count) => {
    const { layout, at } = shownAt(sameSpot(count));
    const distances = [...at.values()].map((spot) => Math.hypot(spot.x - 200, spot.y - 300));
    for (const distance of distances) expect(distance).toBeCloseTo(distances[0]);
    expect(closest([...at.values()])).toBeGreaterThanOrEqual(fanRules.spacing - 0.01);
    for (const [id, spot] of at) {
      // A pin points down when not turned; turned clockwise by its turn, it points from its place to the spot.
      const turn = (layout.turns.get(id)! * Math.PI) / 180;
      const pointing = { x: -Math.sin(turn), y: Math.cos(turn) };
      const toSpot = { x: (200 - spot.x) / distances[0], y: (300 - spot.y) / distances[0] };
      expect(pointing.x).toBeCloseTo(toSpot.x);
      expect(pointing.y).toBeCloseTo(toSpot.y);
    }
  });

  it('puts one petal on top of an odd flower, pointing straight down', () => {
    const { layout, at } = shownAt(sameSpot(3));
    const top = [...at.entries()].sort(([, p], [, q]) => p.y - q.y)[0][0];
    expect(at.get(top)!.x).toBeCloseTo(200);
    expect(layout.turns.get(top)).toBeCloseTo(0);
  });

  it('groups markers by their middle, so pins that stand above their spot fan out by how they look', () => {
    // A pin's tip is 50 pixels under a round marker, so far enough apart, but the pin's body stands right on it.
    const { layout } = shownAt([
      { id: 'pin', x: 200, y: 310, lift: 28 },
      { id: 'round', x: 200, y: 260 },
      { id: 'far', x: 200, y: 500, lift: 28 },
    ]);
    expect(layout.offsets.has('pin')).toBe(true);
    expect(layout.offsets.has('round')).toBe(true);
    expect(layout.offsets.has('far')).toBe(false);
  });

  it('spreads markers that are only close together, not just exactly on one spot', () => {
    const { at } = shownAt([
      { id: 'a', x: 200, y: 300 },
      { id: 'b', x: 210, y: 305 },
      { id: 'c', x: 195, y: 290 },
    ]);
    expect(closest([...at.values()])).toBeGreaterThanOrEqual(fanRules.spacing - 0.01);
  });

  it('counts a chain of close markers as one group', () => {
    const { layout } = shownAt([
      { id: 'a', x: 0, y: 0 },
      { id: 'b', x: 40, y: 0 },
      { id: 'c', x: 80, y: 0 },
    ]);
    expect(layout.offsets.size).toBe(3);
  });

  it('takes in a marker that a fan would land on, so nothing ends up covered', () => {
    // Two on one spot fan out to the left and right; a third stands just where the right one would go.
    const points = [...sameSpot(2), { id: 'beside', x: 200 + fanRules.spacing * 0.75, y: 300 }];
    const { at } = shownAt(points);
    expect(closest([...at.values()])).toBeGreaterThanOrEqual(fanRules.near);
  });

  it('keeps a fixed marker on its spot, in the middle of the flower', () => {
    const { layout } = shownAt([{ id: 'me', x: 200, y: 300, fixed: true }, ...sameSpot(3)]);
    expect(layout.offsets.has('me')).toBe(false);
    expect(layout.offsets.size).toBe(3);
  });

  it('never fans a single marker away from a fixed one', () => {
    const { layout } = shownAt([{ id: 'me', x: 200, y: 300, fixed: true }, { id: 'q', x: 205, y: 300 }]);
    expect(layout.offsets.size).toBe(0);
  });

  it('leaves two fixed markers alone', () => {
    const { layout } = shownAt([
      { id: 'a', x: 0, y: 0, fixed: true },
      { id: 'b', x: 0, y: 0, fixed: true },
    ]);
    expect(layout.offsets.size).toBe(0);
  });

  it('puts a big group on one pile while the map can still zoom in', () => {
    const { layout } = shownAt([{ id: 'me', x: 200, y: 300, fixed: true }, ...sameSpot(fanRules.maxFan + 1)]);
    expect(layout.offsets.size).toBe(0);
    expect(layout.piles).toHaveLength(1);
    expect(layout.piles[0].ids).toHaveLength(fanRules.maxFan + 1);
    expect(layout.piles[0].ids).not.toContain('me');
  });

  it('fans a big group in a spiral once the map cannot zoom in further', () => {
    const { layout, at } = shownAt(sameSpot(20), false);
    expect(layout.piles).toEqual([]);
    expect(layout.offsets.size).toBe(20);
    expect(closest([...at.values()])).toBeGreaterThanOrEqual(fanRules.near);
  });

  it('handles separate groups on their own', () => {
    const { layout } = shownAt([...sameSpot(2, 'a'), ...sameSpot(2, 'b').map((point) => ({ ...point, x: 900 }))]);
    expect(layout.offsets.size).toBe(4);
    for (const id of ['a0', 'a1']) expect(Math.abs(layout.offsets.get(id)![0])).toBeLessThan(fanRules.spacing * 2);
  });
});
