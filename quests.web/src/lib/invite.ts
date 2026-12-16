import type { Locale } from '../i18n/locale';
import type { Person } from '../types/api';

// Mirrors ShareCodes on the API: base64url, plus hex for quests from before codes were base64url.
const linkPattern = /^\/q\/([A-Za-z0-9_-]{6,20})\/?$/;

/** The code in a quest's link (`/q/{code}`), or null on any other address. */
export function inviteCode(pathname: string): string | null {
  return linkPattern.exec(pathname)?.[1] ?? null;
}

export const questLink = (code: string, origin: string) => `${origin}/q/${code}`;

/** "Sam and Alex see this quest", for the maker's card. */
export function seenByLine(invitees: Person[], locale: Locale): string {
  if (invitees.length === 0) return locale === 'nl' ? 'Alleen jij, tot je hem deelt' : 'Only you, until you share it';
  // British English: no comma before "and", like the rest of the app's English.
  const names = new Intl.ListFormat(locale === 'en' ? 'en-GB' : 'nl', { type: 'conjunction' }).format(invitees.map((person) => person.name));
  if (locale === 'nl') return `${names} ${invitees.length === 1 ? 'ziet' : 'zien'} deze quest`;
  return `${names} ${invitees.length === 1 ? 'sees' : 'see'} this quest`;
}
