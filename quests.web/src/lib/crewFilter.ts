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

export function inShownCrew<T extends { crewId: string }>(quests: T[], crewId: string | null): T[] {
  return crewId === null ? quests : quests.filter((quest) => quest.crewId === crewId);
}
