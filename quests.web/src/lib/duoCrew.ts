// Mirrors Crew.NameMaxLength on the API.
const maxLength = 30;

/** A crew for two is named after both, so each sees at a glance whose map it is. */
export function duoCrewName(me: string, other: string): string {
  return `${me.trim()} & ${other.trim()}`.slice(0, maxLength).trimEnd();
}
