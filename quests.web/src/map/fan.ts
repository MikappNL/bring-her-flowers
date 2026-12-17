/**
 * A marker on screen, in pixels: the spot it points at, and how far its middle stands above that (half a pin; nothing
 * for a round marker that sits on its spot). A fixed one (where you are) never moves; the others fan out above it.
 */
export type FanPoint = { id: string; x: number; y: number; lift?: number; fixed?: boolean };

export type FanLayout = {
  /** How far each moved marker shifts, in pixels; a marker not in here stays on its spot. */
  offsets: Map<string, [dx: number, dy: number]>;
  /** Groups too big to fan while the map can still zoom in: one tile with a count stands in their place. */
  piles: { ids: string[] }[];
};

export const fanRules = {
  /** Closer than this on screen, two markers cover each other (a pin is 56 pixels wide). */
  near: 48,
  /** The room between neighbours in a fan, a little more than a pin, so each stays its own tap target. */
  spacing: 64,
  /** The angle between two neighbouring ribs of a fan, and the widest a fan opens (its ends stay above the spot). */
  rib: 50,
  widest: 160,
  /** A bigger group would cover half a phone, so it waits on a pile until zooming in thins it out. */
  maxFan: 8,
};

/**
 * Spreads markers that cover each other into a fan: an arc above their shared spot, each on a rib back to its own place.
 * Zooming in moves them apart on screen, so a group falls apart by itself once there is room; markers on the very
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
  const middle = (point: FanPoint, [dx, dy]: [number, number] = [0, 0]) => ({ x: point.x + dx, y: point.y + dy - (point.lift ?? 0) });
  let shown = points.map((point) => middle(point));
  let layout = spread(points, parent.map((_, i) => root(i)), canZoomIn);
  for (let round = 0; round < points.length; round++) {
    let joined = false;
    for (let i = 0; i < shown.length; i++)
      for (let j = i + 1; j < shown.length; j++)
        if (bothShown(layout, points[i], points[j]) && distance(shown[i], shown[j]) < fanRules.near) joined = join(i, j) || joined;
    if (!joined) break;
    layout = spread(points, parent.map((_, i) => root(i)), canZoomIn);
    shown = points.map((point) => middle(point, layout.offsets.get(point.id)));
  }
  return layout;
}

function bothShown(layout: FanLayout, a: FanPoint, b: FanPoint) {
  return !layout.piles.some((pile) => pile.ids.includes(a.id) || pile.ids.includes(b.id));
}

function distance(a: { x: number; y: number }, b: { x: number; y: number }) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Fans out or piles up each group; `groupOf` gives every point's group. */
function spread(points: FanPoint[], groupOf: number[], canZoomIn: boolean): FanLayout {
  const layout: FanLayout = { offsets: new Map(), piles: [] };
  const groups = new Map<number, FanPoint[]>();
  points.forEach((point, i) => groups.set(groupOf[i], [...(groups.get(groupOf[i]) ?? []), point]));

  for (const group of groups.values()) {
    const movers = group.filter((point) => !point.fixed);
    const fixed = group.find((point) => point.fixed);
    if (movers.length === 0 || (movers.length === 1 && !fixed)) continue;

    if (movers.length > fanRules.maxFan && canZoomIn) {
      layout.piles.push({ ids: movers.map((point) => point.id) });
      continue;
    }

    // From the middle of their spots, so every rib ends where its marker belongs; a fixed marker in the group stays
    // where it is, and the fan opens far enough to stay clear of it.
    const centre = {
      x: movers.reduce((sum, point) => sum + point.x, 0) / movers.length,
      y: movers.reduce((sum, point) => sum + point.y, 0) / movers.length,
    };
    const lift = Math.max(...movers.map((point) => point.lift ?? 0));
    const clear = fixed ? distance(centre, { x: fixed.x, y: fixed.y - (fixed.lift ?? 0) }) + lift + fanRules.near : 0;
    const slots = movers.length > fanRules.maxFan ? spiral(movers.length, clear) : arc(movers.length, clear);
    // Left to right along the arc as their spots lie, so no two ribs cross.
    [...movers].sort((a, b) => a.x - b.x).forEach((point, i) => {
      // The middles lie on the arc, so tall markers at the ends of a fan never stand on their neighbours.
      layout.offsets.set(point.id, [centre.x + slots[i].x - point.x, centre.y + slots[i].y - (point.y - (point.lift ?? 0))]);
    });
  }

  return layout;
}

/** A hand fan: ribs a fixed angle apart, balanced around straight up, opening wider (and longer) with more markers. */
function arc(count: number, clear: number) {
  const step = count > 1 ? Math.min(fanRules.rib, fanRules.widest / (count - 1)) * (Math.PI / 180) : 0;
  const fit = count > 1 ? fanRules.spacing / (2 * Math.sin(step / 2)) : 0;
  // Never so short that the rib vanishes, and clear of a marker that stays put.
  const radius = Math.max(fit, fanRules.spacing * 0.875, clear);
  return Array.from({ length: count }, (_, i) => {
    const angle = -Math.PI / 2 + (i - (count - 1) / 2) * step;
    return { x: radius * Math.cos(angle), y: radius * Math.sin(angle) };
  });
}

/** A spiral with a turn's width and a step along it of one spacing, so no two markers touch however many share a spot. */
function spiral(count: number, clear: number) {
  const slots = [];
  let angle = -Math.PI / 2;
  for (let i = 0; i < count; i++) {
    const radius = Math.max(fanRules.spacing, clear) + (fanRules.spacing / (2 * Math.PI)) * (angle + Math.PI / 2);
    slots.push({ x: radius * Math.cos(angle), y: radius * Math.sin(angle) });
    angle += fanRules.spacing / radius;
  }
  return slots;
}
