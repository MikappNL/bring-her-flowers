import { ChartColumn, Eye, EyeOff, LocateFixed, Users } from 'lucide-react';
import { localized, useText } from '../i18n/locale';
import { appName } from '../lib/app';
import type { Crew, Me } from '../types/api';
import { Avatar } from './account/Avatar';
import { CrewMark } from './crews/CrewMark';
import { LanguageSwitch } from './LanguageSwitch';

const texts = {
  profile: localized({ en: 'Your profile', nl: 'Je profiel' }),
  points: localized({ en: '{points} pts', nl: '{points} ptn' }),
  hideDone: localized({ en: 'Hide done ({count})', nl: 'Verberg gedaan ({count})' }),
  showDone: localized({ en: 'Show done ({count})', nl: 'Toon gedaan ({count})' }),
  locate: localized({ en: 'Show where I am', nl: 'Toon waar ik ben' }),
  admin: localized({ en: 'Admin: how many play', nl: 'Admin: hoeveel mensen spelen' }),
  people: localized({ en: 'Crews and friends', nl: 'Crews en vrienden' }),
  shownCrew: localized({ en: 'Crew on the map', nl: 'Crew op de kaart' }),
  allCrews: localized({ en: 'All crews', nl: 'Alle crews' }),
};

type Props = {
  me: Me | undefined;
  onOpenProfile: () => void;
  /** Done quests on the map; with any, a switch to hide them shows under the name of the app. */
  doneCount: number;
  onToggleHidden: () => void;
  onLocate: () => void;
  crews: Crew[];
  /** The crew the map shows, or null for all. */
  crewId: string | null;
  onShowCrew: (id: string | null) => void;
  onOpenCrews: () => void;
  /** Only for the admin: opens the counts. */
  onOpenAdmin?: () => void;
};

/** The name of the app, and on the right the person's own square and points once they play (the language until then). */
export function TopBar({ me, onOpenProfile, doneCount, onToggleHidden, onLocate, crews, crewId, onShowCrew, onOpenCrews, onOpenAdmin }: Props) {
  const t = useText();
  const hidden = me?.hideCompleted ?? false;
  const shown = crews.find((crew) => crew.id === crewId);

  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-3 p-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
      <div className="flex flex-col items-start gap-2">
        <h1 className="map-tile title pointer-events-auto bg-night px-3 py-1.5 text-xl">{appName}</h1>
        {me && crews.length > 1 && (
          <div className="map-tile pointer-events-auto flex items-center bg-night">
            {shown && <CrewMark look={shown} className="ml-2 size-7" iconSize={16} />}
            <select
              aria-label={t(texts.shownCrew)}
              value={crewId ?? ''}
              onChange={(event) => onShowCrew(event.target.value || null)}
              className="min-h-11 max-w-48 cursor-pointer truncate bg-night px-3 text-[15px] font-semibold text-on-night"
            >
              <option value="">{t(texts.allCrews)}</option>
              {crews.map((crew) => (
                <option key={crew.id} value={crew.id}>
                  {crew.name}
                </option>
              ))}
            </select>
          </div>
        )}
        {me && doneCount > 0 && (
          <button
            type="button"
            onClick={onToggleHidden}
            className="map-tile pointer-events-auto flex min-h-11 cursor-pointer items-center gap-1.5 bg-night px-3 text-[15px] text-on-night-muted hover:text-on-night"
          >
            {hidden ? <Eye size={16} aria-hidden="true" /> : <EyeOff size={16} aria-hidden="true" />}
            {t(hidden ? texts.showDone : texts.hideDone).replace('{count}', String(doneCount))}
          </button>
        )}
      </div>
      <div className="pointer-events-auto flex flex-col items-end gap-2">
        {me ? (
          <button type="button" onClick={onOpenProfile} aria-label={t(texts.profile)} className="map-tile flex cursor-pointer items-center gap-2 bg-night pr-3">
            <Avatar name={me.name} colour={me.colour} emoji={me.emoji} />
            <span className="flex flex-col items-start">
              <span className="title max-w-32 truncate text-lg">{me.name}</span>
              <span className="text-[15px] leading-none font-semibold text-accent tabular-nums">
                {t(texts.points).replace('{points}', String(me.points))}
              </span>
            </span>
          </button>
        ) : (
          <LanguageSwitch />
        )}
        {me && (
          <button
            type="button"
            onClick={onOpenCrews}
            aria-label={t(texts.people)}
            title={t(texts.people)}
            className="map-tile grid size-11 cursor-pointer place-items-center bg-night text-on-night-muted hover:text-on-night"
          >
            <Users size={20} aria-hidden="true" />
          </button>
        )}
        {me && 'geolocation' in navigator && (
          <button
            type="button"
            onClick={onLocate}
            aria-label={t(texts.locate)}
            title={t(texts.locate)}
            className="map-tile grid size-11 cursor-pointer place-items-center bg-night text-on-night-muted hover:text-on-night"
          >
            <LocateFixed size={20} aria-hidden="true" />
          </button>
        )}
        {onOpenAdmin && (
          <button
            type="button"
            onClick={onOpenAdmin}
            aria-label={t(texts.admin)}
            title={t(texts.admin)}
            className="map-tile grid size-11 cursor-pointer place-items-center bg-night text-on-night-muted hover:text-on-night"
          >
            <ChartColumn size={20} aria-hidden="true" />
          </button>
        )}
      </div>
    </header>
  );
}
