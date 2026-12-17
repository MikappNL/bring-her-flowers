export type Place = { longitude: number; latitude: number };

/** Where the device says someone is; "unknown" when they said no, or the device could not tell in time. */
export type Location = Place | 'finding' | 'unknown';

export type StartView =
  | { kind: 'here'; center: [lng: number, lat: number] }
  | { kind: 'quests'; corners: [[lng: number, lat: number], [lng: number, lat: number]] }
  | { kind: 'stay' };

/**
 * Where the map opens: where someone is, since a quest is usually something nearby; while the device still looks,
 * the last place it found; without either, all of their quests at once. Null while the device is still looking and
 * knows no last place, so the map moves once instead of twice.
 */
export function startView({ location, lastPlace, quests }: { location: Location; lastPlace: Place | null; quests: Place[] }): StartView | null {
  if (location === 'finding') return lastPlace && { kind: 'here', center: [lastPlace.longitude, lastPlace.latitude] };
  if (location !== 'unknown') return { kind: 'here', center: [location.longitude, location.latitude] };
  if (quests.length === 0) return { kind: 'stay' };

  const lngs = quests.map((quest) => quest.longitude);
  const lats = quests.map((quest) => quest.latitude);
  return {
    kind: 'quests',
    corners: [
      [Math.min(...lngs), Math.min(...lats)],
      [Math.max(...lngs), Math.max(...lats)],
    ],
  };
}
