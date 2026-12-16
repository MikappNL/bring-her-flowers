import type { ExpressionSpecification } from 'maplibre-gl';
import type { MapPalette } from './palette';

/*
 * The places on the map that help to put a quest somewhere, by OpenMapTiles' `poi` subclass (OpenStreetMap's own tag):
 * supermarkets, florists and fine shops, adult shops (Questpin is for adults), somewhere to eat or drink, what is
 * worth seeing, places of worship and the green to meet in. Peaks come from their own layer. Everything else (bus
 * stops, banks, offices, corner shops) stays off, so the map keeps its calm.
 */
export const poiKinds = {
  supermarket: ['supermarket'],
  florist: ['florist'],
  luxury: ['jewelry', 'perfumery', 'cosmetics', 'boutique', 'watches', 'chocolate'],
  adult: ['erotic'],
  food: ['restaurant', 'fast_food'],
  drink: ['cafe', 'bar', 'pub', 'biergarten'],
  sight: ['attraction', 'castle', 'monument', 'museum', 'theatre', 'cinema', 'zoo', 'viewpoint'],
  worship: ['place_of_worship'],
  green: ['park', 'garden', 'playground'],
  peak: [],
} as const satisfies Record<string, readonly string[]>;

export type PoiKind = keyof typeof poiKinds;

const imagePrefix = 'poi';

/**
 * The icon's name carries its colours, so a map that changes theme asks for new icons instead of keeping the old
 * ones MapLibre still holds under the same name.
 */
export function poiImageId(kind: PoiKind, palette: MapPalette): string {
  return [imagePrefix, kind, palette.streetLabel.slice(1), palette.street.slice(1)].join('-');
}

export function readPoiImageId(id: string): { kind: PoiKind; ink: string; halo: string } | null {
  const [prefix, kind, ink, halo] = id.split('-');
  if (prefix !== imagePrefix || !(kind in poiKinds) || !ink || !halo) return null;
  return { kind: kind as PoiKind, ink: `#${ink}`, halo: `#${halo}` };
}

const shown = Object.entries(poiKinds).filter(([, subclasses]) => subclasses.length > 0);

export const poiSubclasses: string[] = shown.flatMap(([, subclasses]) => [...subclasses]);

export function poiIconExpression(palette: MapPalette): ExpressionSpecification {
  const cases = shown.flatMap(([kind, subclasses]) => [[...subclasses], poiImageId(kind as PoiKind, palette)]);
  return ['match', ['get', 'subclass'], ...cases, ''] as unknown as ExpressionSpecification;
}
