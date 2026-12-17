/**
 * A marker on screen, in pixels: the spot it points at, and how far its middle stands above that (half a pin; nothing
 * for a round marker that sits on its spot). A fixed one (where you are) never moves and never joins a fan: it is
 * small and drawn on top, so in the middle of a flower it reads as its heart.
 */
export type FanPoint = { id: string; x: number; y: number; lift?: number; fixed?: boolean };

export type FanLayout = {
  /** How far each moved marker shifts, in pixels; a marker not in here stays on its spot. */
  offsets: Map<string, [dx: number, dy: number]>;
  /** How far each moved pin turns, in degrees clockwise from pointing down, so its tip points at the shared spot. */
  turns: Map<string, number>;
  /** Groups too big to fan while the map can still zoom in: one tile with a count stands in their place. */
  piles: { ids: string[] }[];
};

export const fanRules = {
  /** Closer than this on screen, two markers cover each other (a pin is 56 pixels wide). */
  near: 48,
  /** The room between neighbours in a fan, a little more than a pin, so each stays its own tap target. */
  spacing: 64,
  /** A bigger group would cover half a phone, so it waits on a pile until zooming in thins it out. */
  maxFan: 8,
};

/**
 * Spreads markers that cover each other into a fan: a ring around their shared spot like the petals of a flower, each
 * pin turned to point at it. Zooming in moves them apart on screen, so a group falls apart by itself once there is room; markers on the very
 * same spot stay a fan, also at the closest zoom.
 */
export function fanOut(points: FanPoint[], canZoomIn: boolean): FanLayout {
  const parent = points.map((_, i) => i);
  const root = (i: number): number => (parent[i] === i ? i : (parent[i] = root(parent[i])));
  const join = (i: number, j: number) => {
    if (root(i) === root(j)) return false;
    parent[root(j)] = root(i);
    return true;
  };

  // Markers that cover each other, also through a chain of neighbours, form a group. A fan can land on a marker
  // outside its group, so those join it and the group fans again, until nothing covers anything.
  const middle = (point: FanPoint, [dx, dy]: [number, number] = [0, 0]) => ({
    x: point.x + dx,
    y: point.y + dy - (point.lift ?? 0),
  });
  let shown = points.map((point) => middle(point));
  let layout = spread(points, parent.map((_, i) => root(i)), canZoomIn);
  for (let round = 0; round < points.length; round++) {
    let joined = false;
    for (let i = 0; i < shown.length; i++)
      for (let j = i + 1; j < shown.length; j++)
        if (movable(layout, points[i], points[j]) && distance(shown[i], shown[j]) < fanRules.near) joined = join(i, j) || joined;
    if (!joined) break;
    layout = spread(points, parent.map((_, i) => root(i)), canZoomIn);
    shown = points.map((point) => middle(point, layout.offsets.get(point.id)));
  }
  return layout;
}

/** Neither stays put nor waits on a pile, so the two can still fan out together. */
function movable(layout: FanLayout, a: FanPoint, b: FanPoint) {
  return !a.fixed && !b.fixed && !layout.piles.some((pile) => pile.ids.includes(a.id) || pile.ids.includes(b.id));
}

function distance(a: { x: number; y: number }, b: { x: number; y: number }) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Fans out or piles up each group; `groupOf` gives every point's group. */
function spread(points: FanPoint[], groupOf: number[], canZoomIn: boolean): FanLayout {
  const layout: FanLayout = { offsets: new Map(), turns: new Map(), piles: [] };
  const groups = new Map<number, FanPoint[]>();
  points.forEach((point, i) => {
    if (!point.fixed) groups.set(groupOf[i], [...(groups.get(groupOf[i]) ?? []), point]);
  });

  for (const movers of groups.values()) {
    if (movers.length < 2) continue;

    if (movers.length > fanRules.maxFan && canZoomIn) {
      layout.piles.push({ ids: movers.map((point) => point.id) });
      continue;
    }

    // Around the middle of their spots.
    const centre = {
      x: movers.reduce((sum, point) => sum + point.x, 0) / movers.length,
      y: movers.reduce((sum, point) => sum + point.y, 0) / movers.length,
    };
    const slots = movers.length > fanRules.maxFan ? spiral(movers.length) : ring(movers.length);
    // Round the ring as their spots lie around the middle, so each petal leans towards its own place.
    const around = (point: FanPoint) => (point.x === centre.x && point.y === centre.y ? 0 : Math.atan2(point.y - centre.y, point.x - centre.x));
    [...movers].sort((a, b) => around(a) - around(b)).forEach((point, i) => {
      // The middles lie on the ring, so a tall marker never stands on its neighbour.
      layout.offsets.set(point.id, [centre.x + slots[i].x - point.x, centre.y + slots[i].y - (point.y - (point.lift ?? 0))]);
      const turn = (Math.atan2(-slots[i].y, -slots[i].x) * 180) / Math.PI - 90;
      layout.turns.set(point.id, turn <= -180 ? turn + 360 : turn);
    });
  }

  return layout;
}

/** Evenly round the spot: one petal on top, or two side by side, so the flower stands balanced. */
function ring(count: number) {
  const step = (2 * Math.PI) / count;
  const fit = count > 1 ? fanRules.spacing / (2 * Math.sin(step / 2)) : 0;
  // Close enough that the tips nearly meet in the middle, never on top of each other.
  const radius = Math.max(fit, fanRules.spacing * 0.625);
  const start = -Math.PI / 2 - (count % 2 === 0 ? step / 2 : 0);
  return Array.from({ length: count }, (_, i) => ({ x: radius * Math.cos(start + i * step), y: radius * Math.sin(start + i * step) }));
}

/** A spiral with a turn's width and a step along it of one spacing, so no two markers touch however many share a spot. */
function spiral(count: number) {
  const slots = [];
  let angle = -Math.PI / 2;
  for (let i = 0; i < count; i++) {
    const radius = fanRules.spacing + (fanRules.spacing / (2 * Math.PI)) * (angle + Math.PI / 2);
    slots.push({ x: radius * Math.cos(angle), y: radius * Math.sin(angle) });
    angle += fanRules.spacing / radius;
  }
  return slots;
}
