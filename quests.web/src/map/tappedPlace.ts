import { poiTiers } from './poi';

export type TappedPlace = { name: string | null; longitude: number; latitude: number };

type Feature = { layer: { id: string }; properties: Record<string, unknown>; geometry: { type: string; coordinates: unknown } };

/** The layers whose icons can be tapped to put a quest there. */
export const tappablePlaceLayers = [...poiTiers.map((tier) => `poi-${tier.id}`), 'peak'];

/** A tapped icon gives its own place and name, so the quest lands on it; anywhere else gives the spot itself. */
export function tappedPlace(features: Feature[], at: { lng: number; lat: number }): TappedPlace {
  const place = features.find((feature) => tappablePlaceLayers.includes(feature.layer.id) && feature.geometry.type === 'Point');
  if (!place) return { name: null, longitude: at.lng, latitude: at.lat };
  const [longitude, latitude] = place.geometry.coordinates as [number, number];
  const name = typeof place.properties.name === 'string' ? place.properties.name : null;
  return { name, longitude, latitude };
}
