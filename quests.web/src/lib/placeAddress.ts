/** The line under a quest: the tapped place's name, then the address the search found there. */
export function placeAddress(name: string | null, found: string | null): string | null {
  if (!name) return found;
  if (!found) return name;
  return found.startsWith(name) ? found : `${name}, ${found}`;
}
