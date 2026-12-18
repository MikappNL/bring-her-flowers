import type { ExpressionSpecification } from 'maplibre-gl';
import type { MapPalette } from './palette';

/*
 * The places on the map that help to put a quest somewhere, by OpenMapTiles' `poi` subclass (OpenStreetMap's own tag),
 * or its class where the subclass only names a faith. Adult shops are in: Questpin is for adults. Everything else
 * (bus stops, banks, offices, phone shops) stays off, so the map keeps its calm. Peaks come from their own layer.
 */
export const poiKinds = {
  supermarket: { subclasses: ['supermarket'] },
  florist: { subclasses: ['florist'] },
  clothes: { subclasses: ['clothes', 'shoes', 'boutique', 'fashion', 'bag'] },
  treats: { subclasses: ['chocolate', 'confectionery', 'pastry', 'bakery', 'cheese', 'deli', 'tea', 'coffee'] },
  liquor: { subclasses: ['alcohol', 'wine', 'beverages'] },
  jewelry: { subclasses: ['jewelry'] },
  watches: { subclasses: ['watches'] },
  care: { subclasses: ['cosmetics', 'perfumery', 'beauty', 'chemist'] },
  pharmacy: { subclasses: ['pharmacy'] },
  adult: { subclasses: ['erotic'] },
  food: { subclasses: ['restaurant', 'fast_food'] },
  drink: { subclasses: ['cafe', 'bar', 'pub', 'biergarten'] },
  sight: { subclasses: ['attraction', 'castle', 'monument', 'museum', 'theatre', 'cinema', 'zoo', 'viewpoint'] },
  worship: { classes: ['place_of_worship'] },
  green: { subclasses: ['park', 'garden', 'playground'] },
  peak: {},
} as const satisfies Record<string, { classes?: readonly string[]; subclasses?: readonly string[] }>;

export type PoiKind = keyof typeof poiKinds;

/*
 * A city centre holds hundreds of shops. What people know a place by shows first, everyday stops a step closer and
 * the rest only up close, where there is room for them; within a tier, the map gives way in this order.
 */
export const poiTiers = [
  { id: 'landmark', minzoom: 14, kinds: ['sight', 'worship', 'green'] },
  { id: 'everyday', minzoom: 15, kinds: ['supermarket', 'pharmacy', 'food', 'drink'] },
  { id: 'shop', minzoom: 16, kinds: ['florist', 'treats', 'liquor', 'jewelry', 'watches', 'clothes', 'care', 'adult'] },
] as const satisfies readonly { id: string; minzoom: number; kinds: readonly PoiKind[] }[];

/** What people know a place by gets a tile of its own, so the first icons on the map read as the ones to steer by. */
export function isLandmark(kind: PoiKind): boolean {
  return (poiTiers[0].kinds as readonly PoiKind[]).includes(kind);
}

export function poiKindOf(poiClass: string, subclass: string): PoiKind | null {
  for (const [kind, rule] of Object.entries(poiKinds) as [PoiKind, { classes?: readonly string[]; subclasses?: readonly string[] }][]) {
    if (rule.classes?.includes(poiClass) || rule.subclasses?.includes(subclass)) return kind;
  }
  return null;
}

/**
 * The icon's name carries its colours, so a map that changes theme asks for new icons instead of keeping the old
 * ones MapLibre still holds under the same name.
 */
export function poiImageId(kind: PoiKind, palette: MapPalette): string {
  return ['poi', kind, palette.iconInk.slice(1), palette.iconTile.slice(1)].join('-');
}

/** The icon for a place, by the same rules as `poiKindOf`, and an empty name for anything not shown. */
export function poiIconExpression(palette: MapPalette, kinds: readonly PoiKind[] = Object.keys(poiKinds) as PoiKind[]): ExpressionSpecification {
  const bySubclass = kinds.flatMap((kind) => {
    const subclasses: readonly string[] = (poiKinds[kind] as { subclasses?: readonly string[] }).subclasses ?? [];
    return subclasses.length ? [[...subclasses], poiImageId(kind, palette)] : [];
  });
  const byClass = kinds.flatMap((kind) => {
    const classes: readonly string[] = (poiKinds[kind] as { classes?: readonly string[] }).classes ?? [];
    return classes.length ? [[...classes], poiImageId(kind, palette)] : [];
  });
  const subclassMatch = bySubclass.length ? ['match', ['get', 'subclass'], ...bySubclass, ''] : '';
  // MapLibre's types only know a match written out in full; one built from these lists TypeScript cannot check.
  return (byClass.length ? ['match', ['get', 'class'], ...byClass, subclassMatch] : subclassMatch) as ExpressionSpecification;
}
