import type { ReactNode } from 'react';
import { CircleCheck, Clock, Hourglass, House, LocateFixed, MapPin, X } from 'lucide-react';
import { localized, useLocale, useText } from '../../i18n/locale';
import { atSpotLine } from '../../lib/atSpot';
import { doneByLine, isDone } from '../../lib/questDone';
import { goingLine, goingPeople, isEvent } from '../../lib/going';
import { endedLine, timeLine, timeState } from '../../lib/questTime';
import type { Quest } from '../../types/api';
import { Avatar } from '../account/Avatar';
import { RouteButton } from './RouteButton';

type Props = {
  quest: Pick<Quest, 'title' | 'description' | 'points' | 'latitude' | 'longitude' | 'address' | 'maker' | 'completedBy' | 'everyoneCompletes' | 'completions' | 'doneByMe'> &
    Partial<Pick<Quest, 'isPublic' | 'completionCount' | 'onlyAtSpot' | 'atHomeOf' | 'startsOn' | 'endsOn' | 'going' | 'isMine'>>;
  /** A small pink label on the top edge, such as "Example". */
  tag?: string;
  children?: ReactNode;
  /** Shows a cross in the corner; the map closes it too, with a tap beside it. */
  onClose?: () => void;
  /** The person looking, who reads "Jij" in the line of who is in. */
  viewerId?: string;
};

const texts = {
  close: localized({ en: 'Close', nl: 'Sluiten' }),
  everyone: localized({ en: 'Everyone can do this one', nl: 'Iedereen kan deze doen' }),
  public: localized({ en: 'Anyone with the QR code can do this one', nl: 'Iedereen met de QR-code kan deze doen' }),
  atHome: localized({ en: "At {name}'s home", nl: 'Bij {name} thuis' }),
  reward: localized({ en: '+{points} points from {name}', nl: '+{points} punten van {name}' }),
};

/** The mission card: night blue with straight corners, a pink line on top and the maker's square in their colour. */
export function QuestCard({ quest, tag, children, onClose, viewerId }: Props) {
  const t = useText();
  const { locale } = useLocale();
  const doneBy = doneByLine(quest, locale);
  const now = new Date();
  const times = { startsOn: quest.startsOn ?? null, endsOn: quest.endsOn ?? null };
  const ended = timeState(times, now) === 'ended';
  const when = ended ? endedLine(times.endsOn!, locale, now) : timeLine(times, locale, now);
  // Once it is done for the person looking, or over, there is nowhere left to go.
  const route = !isDone(quest) && !ended;
  const going = quest.going ?? [];
  // Who is coming matters until it ends; after that "Done by" says who was there, and nobody is listed for not coming.
  const showGoing =
    isEvent({ startsOn: quest.startsOn ?? null, everyoneCompletes: quest.everyoneCompletes, isPublic: quest.isPublic ?? false }) &&
    !ended &&
    (going.length > 0 || quest.isMine === true);
  // A home has no address line here: that stays on its owner's phone, so the card names whose home it is.
  const place = quest.atHomeOf ? t(texts.atHome).replace('{name}', quest.atHomeOf.name) : quest.address;

  return (
    <article className="card-line relative w-full max-w-sm bg-night p-4 text-on-night">
      {tag && <p className="title absolute -top-5 right-0 bg-accent px-2 pt-0.5 text-base text-on-accent">{tag}</p>}
      <header className="flex items-center gap-3">
        <Avatar name={quest.maker.name} colour={quest.maker.colour} emoji={quest.maker.emoji} />
        <h2 className="title min-w-0 flex-1 text-2xl break-words">{quest.title}</h2>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label={t(texts.close)}
            className="-mt-2 -mr-2 grid size-11 shrink-0 cursor-pointer place-items-center self-start text-on-night-muted hover:text-on-night"
          >
            <X size={24} aria-hidden="true" />
          </button>
        )}
      </header>
      <p className="mt-3 font-semibold text-accent">
        {t(texts.reward).replace('{points}', String(quest.points)).replace('{name}', quest.maker.name)}
      </p>
      {quest.everyoneCompletes && <p className="mt-1 text-[15px] text-on-night-muted">{t(quest.isPublic ? texts.public : texts.everyone)}</p>}
      {when && !isDone(quest) && (
        <p className="mt-1 flex items-center gap-1.5 text-[15px] text-on-night-muted">
          {ended ? <Hourglass size={16} aria-hidden="true" className="shrink-0" /> : <Clock size={16} aria-hidden="true" className="shrink-0" />}
          {when}
        </p>
      )}
      {showGoing && (
        <div className="mt-1.5 flex items-center gap-2 text-[15px] text-on-night-muted">
          {going.length > 0 && (
            <span className="flex -space-x-1">
              {goingPeople(going, viewerId ?? null)
                .slice(0, 4)
                .map((person) => (
                  <Avatar key={person.id} name={person.name} colour={person.colour} emoji={person.emoji} className="size-6 text-sm ring-2 ring-night" />
                ))}
            </span>
          )}
          <p>{goingLine(going, viewerId ?? null, locale)}</p>
        </div>
      )}
      {quest.onlyAtSpot && !doneBy && !ended && (
        <p className="mt-1 flex items-center gap-1.5 text-[15px] text-on-night-muted">
          <LocateFixed size={16} aria-hidden="true" className="shrink-0" />
          {t(atSpotLine)}
        </p>
      )}
      {doneBy && (
        <p className="mt-1 flex items-center gap-1.5 font-semibold text-done">
          <CircleCheck size={18} aria-hidden="true" className="shrink-0" />
          {doneBy}
        </p>
      )}
      {quest.description && <p className="mt-1 break-words">{quest.description}</p>}
      {(place || route) && (
        <div className="mt-3 flex items-center gap-3 border-t border-night-line pt-3">
          <p className="flex min-w-0 flex-1 items-center gap-1.5 text-[15px] break-words text-on-night-muted">
            {place && (
              <>
                {quest.atHomeOf ? <House size={16} aria-hidden="true" className="shrink-0" /> : <MapPin size={16} aria-hidden="true" className="shrink-0" />}
                {place}
              </>
            )}
          </p>
          {route && <RouteButton latitude={quest.latitude} longitude={quest.longitude} label={place ?? quest.title} />}
        </div>
      )}
      {children}
    </article>
  );
}
