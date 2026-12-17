import { localized, type Locale } from '../i18n/locale';

/** How near the pin a quest that is ticked off at the spot may be done: a phone's GPS between buildings, a big square. */
export const spotRadius = 150;

/** What the quest card and the poster say, so whoever goes knows it before they go. */
export const atSpotLine = localized({
  en: `Tick it off at the spot, within ${spotRadius} m`,
  nl: `Afvinken op de plek zelf, binnen ${spotRadius} m`,
});

// Someone on the edge with a shaky fix may be inside; we give them that much of the phone's own doubt, never more.
const benefitOfDoubt = 100;

export type Place = { latitude: number; longitude: number };
export type Fix = Place & { /** How far off the phone says it may be, in metres. */ accuracy: number };

export type SpotCheck = { kind: 'here' } | { kind: 'far'; distance: number } | { kind: 'vague' };

export function distanceInMetres(a: Place, b: Place): number {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const dLat = radians(b.latitude - a.latitude);
  const dLng = radians(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(radians(a.latitude)) * Math.cos(radians(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
}

/** At the spot, clearly too far (with how far), or a fix too vague to tell either way. */
export function checkSpot(fix: Fix, spot: Place): SpotCheck {
  const distance = distanceInMetres(fix, spot);
  if (distance - Math.min(fix.accuracy, benefitOfDoubt) <= spotRadius) return { kind: 'here' };
  if (distance - fix.accuracy > spotRadius) return { kind: 'far', distance };
  return { kind: 'vague' };
}

export function distanceText(metres: number, locale: Locale): string {
  if (metres < 995) return `${Math.round(metres / 10) * 10} m`;
  const kilometres = metres / 1000;
  const shown = kilometres < 10 ? kilometres.toFixed(1) : String(Math.round(kilometres));
  return `${locale === 'nl' ? shown.replace('.', ',') : shown} km`;
}

/** The circle round the pin that the map shows, as GeoJSON for MapLibre. */
export function spotRing(spot: Place) {
  return ring(spot, spotRadius);
}

/** A circle of this many metres round a place, as a polygon the map can draw. */
export function ring(spot: Place, radius: number) {
  const metresPerDegree = 111_195;
  const coordinates: [number, number][] = [];
  for (let step = 0; step <= 64; step++) {
    const angle = (step / 64) * 2 * Math.PI;
    const latitude = spot.latitude + (radius * Math.cos(angle)) / metresPerDegree;
    const longitude = spot.longitude + (radius * Math.sin(angle)) / (metresPerDegree * Math.cos((spot.latitude * Math.PI) / 180));
    coordinates.push([longitude, latitude]);
  }
  coordinates[64] = coordinates[0];
  return { type: 'Feature' as const, properties: {}, geometry: { type: 'Polygon' as const, coordinates: [coordinates] } };
}

/**
 * One fresh, precise fix, asked only at the moment someone ticks a quest off. It stays on the device: the check
 * happens here, so the API never learns where anyone is.
 */
export function findMe(): Promise<Fix | 'denied' | 'unknown'> {
  if (!navigator.geolocation) return Promise.resolve('denied');
  return new Promise((resolve) =>
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ latitude: coords.latitude, longitude: coords.longitude, accuracy: coords.accuracy }),
      // 1 is a refusal; the others mean the phone does not know yet (no signal, or it took too long).
      (error) => resolve(error.code === 1 ? 'denied' : 'unknown'),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 15_000 },
    ),
  );
}
