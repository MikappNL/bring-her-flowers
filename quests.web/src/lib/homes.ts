import type { Person, SharedHome } from '../types/api';
import { distanceInMetres } from './atSpot';

/** Two homes this close are one building, or next door: one tile names both, so neither hides under the other. */
export const sameHomeMetres = 30;

type Share = { friendId: string | null; crewId: string | null };
type CrewPeople = { id: string; members: { id: string }[] };

/** How many people see your home: friends and everyone in the crews, each once, without you. */
export function peopleWhoSee(shares: Share[], crews: CrewPeople[], meId: string): number {
  const people = new Set<string>();
  for (const share of shares) {
    if (share.friendId) people.add(share.friendId);
    const crew = crews.find((option) => option.id === share.crewId);
    for (const member of crew?.members ?? []) people.add(member.id);
  }
  people.delete(meId);
  return people.size;
}

export type HomeTile = { own: boolean; owners: Person[]; latitude: number; longitude: number };

/**
 * The houses on the map: your own and the ones you see exactly, those on the same spot together on one tile. A home
 * seen roughly is only a circle and never joins a tile, or the tile would show where in the circle it is.
 */
export function homeTiles(own: { owner: Person; latitude: number; longitude: number } | null, shared: SharedHome[]): HomeTile[] {
  const tiles: HomeTile[] = own ? [{ own: true, owners: [own.owner], latitude: own.latitude, longitude: own.longitude }] : [];
  for (const home of shared.filter((option) => option.exact)) {
    const near = tiles.find((tile) => distanceInMetres(tile, home) <= sameHomeMetres);
    if (near) near.owners.push(home.owner);
    else tiles.push({ own: false, owners: [home.owner], latitude: home.latitude, longitude: home.longitude });
  }
  return tiles;
}
