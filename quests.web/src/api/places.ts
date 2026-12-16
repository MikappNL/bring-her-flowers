import { api } from './client';

/** A place from the address search, which goes through our API (see PlaceSearch on the server). */
export type Place = { label: string; latitude: number; longitude: number };

export const searchPlaces = (query: string, near: { latitude: number; longitude: number }) =>
  api<Place[]>('GET', `/places?${new URLSearchParams({ query, latitude: String(near.latitude), longitude: String(near.longitude) })}`);

export const placeAt = (latitude: number, longitude: number) =>
  api<Place | null>('GET', `/places/at?${new URLSearchParams({ latitude: String(latitude), longitude: String(longitude) })}`);
