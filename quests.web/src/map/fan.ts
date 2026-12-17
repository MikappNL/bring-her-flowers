/** A marker where it is on screen, in pixels. A fixed one (where you are) never moves; others fan out around it. */
export type FanPoint = { id: string; x: number; y: number; fixed?: boolean };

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
  /** A bigger group would cover half a phone, so it waits on a pile until zooming in thins it out. */
  maxFan: 8,
};

/**
 * Spreads markers that cover each other into a fan around their shared spot, each with a line back to its own place.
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
  let shown = points;
  let layout = spread(points, parent.map((_, i) => root(i)), canZoomIn);
  for (let round = 0; round < points.length; round++) {
    let joined = false;
    for (let i = 0; i < shown.length; i++)
      for (let j = i + 1; j < shown.length; j++)
        if (bothShown(layout, points[i], points[j]) && distance(shown[i], shown[j]) < fanRules.near) joined = join(i, j) || joined;
    if (!joined) break;
    layout = spread(points, parent.map((_, i) => root(i)), canZoomIn);
    shown = points.map((point) => {
      const [dx, dy] = layout.offsets.get(point.id) ?? [0, 0];
      return { ...point, x: point.x + dx, y: point.y + dy };
    });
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

    // Around where you are when you are in the group, else around the middle of the group.
    const centre = fixed ?? {
      x: movers.reduce((sum, point) => sum + point.x, 0) / movers.length,
      y: movers.reduce((sum, point) => sum + point.y, 0) / movers.length,
    };
    const slots = movers.length > fanRules.maxFan ? spiral(movers.length) : circle(movers.length, Boolean(fixed));
    movers.forEach((point, i) => {
      layout.offsets.set(point.id, [centre.x + slots[i].x - point.x, centre.y + slots[i].y - point.y]);
    });
  }

  return layout;
}

/** Evenly around the spot, balanced on the top (two side by side, three as a triangle with one on top). */
function circle(count: number, aroundFixed: boolean) {
  const step = (2 * Math.PI) / count;
  const fit = count > 1 ? fanRules.spacing / (2 * Math.sin(step / 2)) : 0;
  // Never so tight that the line back to the spot vanishes, and clear of a marker that stays in the middle.
  const radius = Math.max(fit, aroundFixed ? fanRules.spacing : fanRules.spacing * 0.75);
  return Array.from({ length: count }, (_, i) => {
    const angle = -Math.PI / 2 + (i - (count - 1) / 2) * step;
    return { x: radius * Math.cos(angle), y: radius * Math.sin(angle) };
  });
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
