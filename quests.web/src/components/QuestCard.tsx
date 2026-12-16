import { MapPin } from 'lucide-react';
import { localized, useText } from '../i18n/locale';

export type QuestCardQuest = {
  title: string;
  description: string;
  points: number;
  address: string;
  makerName: string;
  makerInitial: string;
};

type Props = {
  quest: QuestCardQuest;
  /** A small pink label on the top edge, such as "New quest" or "Example". */
  tag?: string;
};

const texts = {
  reward: localized({ en: '+{points} points from {name}', nl: '+{points} punten van {name}' }),
};

/** The mission card: night blue with straight corners, a pink line on top and the maker's letter in a pink square. */
export function QuestCard({ quest, tag }: Props) {
  const t = useText();

  return (
    <article className="relative w-full max-w-sm border-t-4 border-accent bg-night p-4 text-on-night shadow-[0_8px_24px_rgb(0_0_0/0.35)]">
      {tag && (
        <p className="title absolute -top-5 right-0 bg-accent px-2 pt-0.5 text-base text-on-accent">{tag}</p>
      )}
      <header className="flex items-center gap-3">
        <span aria-hidden="true" className="title grid size-11 shrink-0 place-items-center bg-accent text-2xl text-on-accent">
          {quest.makerInitial}
        </span>
        <h2 className="title min-w-0 text-2xl">{quest.title}</h2>
      </header>
      <p className="mt-3 font-semibold text-accent">{t(texts.reward).replace('{points}', String(quest.points)).replace('{name}', quest.makerName)}</p>
      <p className="mt-1">{quest.description}</p>
      <p className="mt-3 flex items-center gap-1.5 border-t border-night-line pt-3 text-[15px] text-on-night-muted">
        <MapPin size={16} aria-hidden="true" />
        {quest.address}
      </p>
    </article>
  );
}
