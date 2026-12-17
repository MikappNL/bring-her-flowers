import type { Locale } from '../i18n/locale';
import type { Person, Quest } from '../types/api';

/** A moment more people are at: a start, and everyone does it on their own. A poster's is not: strangers scan it. */
export function isEvent(quest: Pick<Quest, 'startsOn' | 'everyoneCompletes' | 'isPublic'>): boolean {
  return quest.startsOn !== null && quest.everyoneCompletes && !quest.isPublic;
}

/** Who is in, the person looking first and the rest in the order they said it. */
export function goingPeople(going: Person[], viewerId: string | null): Person[] {
  const mine = going.filter((person) => person.id === viewerId);
  return [...mine, ...going.filter((person) => person.id !== viewerId)];
}

/**
 * The card's line: "Jij, Lisa, Noor en nog 2 zijn erbij". Three names and a count, all four when there are four
 * ("en nog 1" reads oddly), and for the maker "Nog niemand erbij" until someone is.
 */
export function goingLine(going: Person[], viewerId: string | null, locale: Locale): string {
  const nl = locale === 'nl';
  if (going.length === 0) return nl ? 'Nog niemand erbij' : "Nobody's in yet";

  const people = goingPeople(going, viewerId);
  const names = people.map((person) => (person.id === viewerId ? (nl ? 'Jij' : 'You') : person.name));
  const named = names.slice(0, names.length === 4 ? 4 : 3);
  const more = names.length - named.length;
  const onlyMe = names.length === 1 && people[0].id === viewerId;
  if (onlyMe) return nl ? 'Jij bent erbij' : "You're in";

  const verb = names.length === 1 ? (nl ? 'is erbij' : 'is in') : nl ? 'zijn erbij' : 'are in';
  if (more > 0) return `${named.join(', ')} ${nl ? 'en nog' : 'and'} ${more}${nl ? '' : ' more'} ${verb}`;
  if (named.length === 1) return `${named[0]} ${verb}`;
  return `${named.slice(0, -1).join(', ')} ${nl ? 'en' : 'and'} ${named[named.length - 1]} ${verb}`;
}
