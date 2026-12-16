import type { ReactNode } from 'react';
import { CircleCheck, MapPin } from 'lucide-react';
import { localized, useText } from '../../i18n/locale';
import type { Quest } from '../../types/api';
import { Avatar } from '../account/Avatar';

type Props = {
  quest: Pick<Quest, 'title' | 'description' | 'points' | 'address' | 'maker' | 'completedBy'>;
  /** A small pink label on the top edge, such as "Example". */
  tag?: string;
  children?: ReactNode;
};

const texts = {
  doneBy: localized({ en: 'Done by {name}', nl: 'Gedaan door {name}' }),
  reward: localized({ en: '+{points} points from {name}', nl: '+{points} punten van {name}' }),
};

/** The mission card: night blue with straight corners, a pink line on top and the maker's square in their colour. */
export function QuestCard({ quest, tag, children }: Props) {
  const t = useText();

  return (
    <article className="relative w-full max-w-sm border-t-4 border-accent bg-night p-4 text-on-night shadow-[0_8px_24px_rgb(0_0_0/0.35)]">
      {tag && <p className="title absolute -top-5 right-0 bg-accent px-2 pt-0.5 text-base text-on-accent">{tag}</p>}
      <header className="flex items-center gap-3">
        <Avatar name={quest.maker.name} colour={quest.maker.colour} emoji={quest.maker.emoji} />
        <h2 className="title min-w-0 text-2xl break-words">{quest.title}</h2>
      </header>
      <p className="mt-3 font-semibold text-accent">
        {t(texts.reward).replace('{points}', String(quest.points)).replace('{name}', quest.maker.name)}
      </p>
      {quest.completedBy && (
        <p className="mt-1 flex items-center gap-1.5 font-semibold text-done">
          <CircleCheck size={18} aria-hidden="true" />
          {t(texts.doneBy).replace('{name}', quest.completedBy.name)}
        </p>
      )}
      {quest.description && <p className="mt-1 break-words">{quest.description}</p>}
      {quest.address && (
        <p className="mt-3 flex items-center gap-1.5 border-t border-night-line pt-3 text-[15px] text-on-night-muted">
          <MapPin size={16} aria-hidden="true" className="shrink-0" />
          {quest.address}
        </p>
      )}
      {children}
    </article>
  );
}
