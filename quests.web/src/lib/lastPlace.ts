import type { Place } from '../map/startView';

// Where the device last found someone, so the map opens there at once instead of waiting for a fresh fix. It stays
// on the device, like the location itself, and only roughly (three decimals, about 100 m): enough to open the map,
// not to say which house.
const key = 'last-place';

const rough = (value: number) => Math.round(value * 1000) / 1000;

export function readLastPlace(): Place | null {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? 'null') as Partial<Place> | null;
    if (typeof value?.longitude !== 'number' || typeof value.latitude !== 'number') return null;
    return { longitude: value.longitude, latitude: value.latitude };
  } catch {
    return null;
  }
}

export function saveLastPlace(place: Place): void {
  localStorage.setItem(key, JSON.stringify({ longitude: rough(place.longitude), latitude: rough(place.latitude) }));
}

export function forgetLastPlace(): void {
  localStorage.removeItem(key);
}
