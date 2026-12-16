// Which crew the map shows is a choice per device, like where someone looks; it is not kept on the account.
const storageKey = 'crew';

export function savedCrewId(): string | null {
  return localStorage.getItem(storageKey);
}

export function saveCrewId(id: string | null): void {
  if (id === null) localStorage.removeItem(storageKey);
  else localStorage.setItem(storageKey, id);
}

/** The crew the map shows, or null for all of them; with one crew there is nothing to pick. */
export function shownCrewId(saved: string | null, crews: { id: string }[]): string | null {
  if (crews.length < 2) return null;
  return crews.some((crew) => crew.id === saved) ? saved : null;
}

/**
 * The quests of the shown crew, or all of them. A public quest someone scanned belongs to a crew they are not in, so
 * no pick of theirs could show it: it always shows.
 */
export function inShownCrew<T extends { crewId: string; isPublic?: boolean }>(quests: T[], crewId: string | null, crews: { id: string }[] = []): T[] {
  if (crewId === null) return quests;
  return quests.filter((quest) => quest.crewId === crewId || (quest.isPublic && !crews.some((crew) => crew.id === quest.crewId)));
}
