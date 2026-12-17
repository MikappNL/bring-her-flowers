import { Plus, X } from 'lucide-react';
import { localized, useText } from '../../i18n/locale';
import { crewLines } from '../../lib/crewLook';
import { hangoutTier } from '../../lib/hangout';
import type { Crew } from '../../types/api';
import { Avatar } from '../account/Avatar';
import { Button } from '../ui/Button';
import { CrewMark } from './CrewMark';
import { HangoutIcon } from './HangoutIcon';

const texts = {
  pin: localized({ en: 'Hangout of {crew}: {tier}', nl: 'Hangout van {crew}: {tier}' }),
  members: localized({ en: '{count} people', nl: '{count} mensen' }),
  member: localized({ en: '1 person', nl: '1 persoon' }),
  onlyCrew: localized({ en: 'Only your crew sees this place.', nl: 'Alleen je crew ziet deze plek.' }),
  newQuest: localized({ en: 'New quest here', nl: 'Nieuwe quest hier' }),
  close: localized({ en: 'Close', nl: 'Sluiten' }),
};

const shownFaces = 8;

/** A crew's hangout on the map: a square that grows with the crew, under the crew's name. */
export function HangoutPin({ crew, selected, onSelect }: { crew: Crew; selected: boolean; onSelect: () => void }) {
  const t = useText();
  const tier = hangoutTier(crew.members.length);

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      aria-label={t(texts.pin).replace('{crew}', crew.name).replace('{tier}', t(tier.name).toLocaleLowerCase())}
      className="flex cursor-pointer flex-col items-center gap-1"
    >
      <span
        className={`grid place-items-center border-t-4 bg-night shadow-[0_3px_8px_rgb(0_0_0/0.35)] ${crewLines[crew.colour]} ${selected ? 'outline-3 outline-offset-2 outline-on-night' : ''}`}
        style={{ width: tier.size, height: tier.size }}
      >
        <HangoutIcon tier={tier.id} colour={crew.colour} size={Math.round(tier.size * 0.8)} />
      </span>
      <span aria-hidden="true" className="max-w-40 truncate text-[15px] font-semibold text-on-night italic [text-shadow:0_0_3px_var(--night),0_0_3px_var(--night),0_0_3px_var(--night)]">
        {crew.name}
      </span>
    </button>
  );
}

/** What a tap on a hangout shows: the crew, who is in it, and a quest to make on the spot. */
export function HangoutCard({ crew, onNewQuest, onClose }: { crew: Crew; onNewQuest: () => void; onClose: () => void }) {
  const t = useText();
  const tier = hangoutTier(crew.members.length);
  const count = crew.members.length === 1 ? t(texts.member) : t(texts.members).replace('{count}', String(crew.members.length));

  return (
    <article className={`relative w-full max-w-sm border-t-4 bg-night p-4 text-on-night shadow-[0_8px_24px_rgb(0_0_0/0.35)] ${crewLines[crew.colour]}`}>
      <header className="flex items-center gap-3">
        <CrewMark look={crew} className="size-11" iconSize={24} />
        <h2 className="title min-w-0 flex-1 text-2xl break-words">{crew.name}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={t(texts.close)}
          className="-mt-2 -mr-2 grid size-11 shrink-0 cursor-pointer place-items-center self-start text-on-night-muted hover:text-on-night"
        >
          <X size={24} aria-hidden="true" />
        </button>
      </header>
      <p className="mt-3 font-semibold">
        {t(tier.name)} · {count}
      </p>
      <p className="text-[15px] text-on-night-muted">{t(texts.onlyCrew)}</p>
      <div className="mt-3 flex flex-wrap gap-1" aria-hidden="true">
        {crew.members.slice(0, shownFaces).map((member) => (
          <Avatar key={member.id} name={member.name} colour={member.colour} emoji={member.emoji} className="size-8 text-lg" />
        ))}
      </div>
      <Button className="mt-4 flex w-full items-center justify-center gap-2" onClick={onNewQuest}>
        <Plus size={22} strokeWidth={3} aria-hidden="true" />
        {t(texts.newQuest)}
      </Button>
    </article>
  );
}
