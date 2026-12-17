import type { Locale } from '../i18n/locale';
import { siteUrl } from './app';
import type { Person } from '../types/api';

export type InviteLink = { kind: 'quest' | 'crew' | 'friend'; code: string };

// Mirrors ShareCodes on the API: base64url, plus hex for quests from before codes were base64url.
const linkPattern = /^\/([qcf])\/([A-Za-z0-9_-]{6,20})\/?$/;

/** The quest (`/q/{code}`), crew (`/c/{code}`) or friend (`/f/{code}`) link someone opened, or null on any other address. */
export function inviteLink(pathname: string): InviteLink | null {
  const match = linkPattern.exec(pathname);
  if (!match) return null;
  const kinds = { q: 'quest', c: 'crew', f: 'friend' } as const;
  return { kind: kinds[match[1] as keyof typeof kinds], code: match[2] };
}

export const questLink = (code: string, origin: string) => `${origin}/q/${code}`;
export const crewLink = (code: string, origin: string) => `${origin}/c/${code}`;
export const friendLink = (code: string, origin: string) => `${origin}/f/${code}`;

/** Where shared links point: the page itself on the website, the website from inside the app. */
export const linkOrigin = (inApp: boolean, pageOrigin: string) => (inApp ? siteUrl : pageOrigin);

/** "Sam and Alex see this quest", or "Everyone in Family sees this quest", for the maker's card. */
export function seenByLine(invitees: Person[], wholeCrew: string | null, locale: Locale): string {
  if (wholeCrew !== null) return locale === 'nl' ? `Iedereen in ${wholeCrew} ziet deze quest` : `Everyone in ${wholeCrew} sees this quest`;
  if (invitees.length === 0) return locale === 'nl' ? 'Alleen jij, tot je hem deelt' : 'Only you, until you share it';
  // British English: no comma before "and", like the rest of the app's English.
  const names = new Intl.ListFormat(locale === 'en' ? 'en-GB' : 'nl', { type: 'conjunction' }).format(invitees.map((person) => person.name));
  if (locale === 'nl') return `${names} ${invitees.length === 1 ? 'ziet' : 'zien'} deze quest`;
  return `${names} ${invitees.length === 1 ? 'sees' : 'see'} this quest`;
}
