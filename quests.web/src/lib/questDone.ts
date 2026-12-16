import type { Locale } from '../i18n/locale';
import type { Quest } from '../types/api';

type Done = Pick<Quest, 'completedBy' | 'everyoneCompletes' | 'completions' | 'doneByMe'> & { completionCount?: number };

/** Done for the person looking: by anyone for a quest for one, by themselves for a quest everyone does. */
export function isDone(quest: Done): boolean {
  return quest.everyoneCompletes ? quest.doneByMe : quest.completedBy !== null;
}

/**
 * Who did it, in a line: the one person, or the first three of everyone and how many more. A public quest names only
 * the crew and the person looking, and counts the strangers.
 */
export function doneByLine(quest: Done, locale: Locale): string | null {
  const names = quest.everyoneCompletes ? quest.completions.map((completion) => completion.person.name) : quest.completedBy ? [quest.completedBy.name] : [];
  const total = quest.everyoneCompletes ? Math.max(quest.completionCount ?? 0, names.length) : names.length;
  const nl = locale === 'nl';
  if (total === 0) return null;
  if (names.length === 0) return nl ? `${total} keer gedaan` : `Done ${total} ${total === 1 ? 'time' : 'times'}`;

  const start = nl ? 'Gedaan door' : 'Done by';
  const and = nl ? 'en' : 'and';
  const named = names.slice(0, 3);
  const more = total - named.length;
  if (more > 0) return `${start} ${named.join(', ')} ${nl ? 'en nog' : 'and'} ${more}${nl ? '' : ' more'}`;
  if (named.length === 1) return `${start} ${named[0]}`;
  return `${start} ${named.slice(0, -1).join(', ')} ${and} ${named[named.length - 1]}`;
}
