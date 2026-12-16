import type { Locale } from '../i18n/locale';
import type { Quest } from '../types/api';

type Done = Pick<Quest, 'completedBy' | 'everyoneCompletes' | 'completions' | 'doneByMe'>;

/** Done for the person looking: by anyone for a quest for one, by themselves for a quest everyone does. */
export function isDone(quest: Done): boolean {
  return quest.everyoneCompletes ? quest.doneByMe : quest.completedBy !== null;
}

/** Who did it, in a line: the one person, or the first three of everyone and how many more. */
export function doneByLine(quest: Done, locale: Locale): string | null {
  const names = quest.everyoneCompletes ? quest.completions.map((completion) => completion.person.name) : quest.completedBy ? [quest.completedBy.name] : [];
  if (names.length === 0) return null;

  const nl = locale === 'nl';
  const start = nl ? 'Gedaan door' : 'Done by';
  const and = nl ? 'en' : 'and';
  if (names.length === 1) return `${start} ${names[0]}`;
  if (names.length <= 3) return `${start} ${names.slice(0, -1).join(', ')} ${and} ${names[names.length - 1]}`;
  return `${start} ${names.slice(0, 3).join(', ')} ${nl ? 'en nog' : 'and'} ${names.length - 3}${nl ? '' : ' more'}`;
}
