import { Check, Hourglass } from 'lucide-react';
import { avatarBackgrounds } from '../../lib/avatar';
import { crewEmblemIcons, crewRings, type CrewLook } from '../../lib/crewLook';
import { questKindIcons } from '../../lib/questKinds';
import type { QuestKind } from '../../types/api';

type Props = {
  kind: QuestKind;
  label: string;
  done?: boolean;
  /** Before its start it cannot be done yet, so its icon is quiet. Over: faded, with an hourglass. */
  time?: 'waiting' | 'open' | 'ended';
  /** How far the ring is lit: filling up towards the start, or running down towards the end (`timeProgress`). */
  progress?: { kind: 'filling' | 'draining'; fraction: number } | null;
  selected?: boolean;
  onSelect?: () => void;
  /** The quest's crew, for someone in several: its colour on the ring and its emblem on a corner. */
  crew?: CrewLook;
  /** Made by the person looking: a light drop with a dark icon, so the pink ones are what is left to hunt. */
  mine?: boolean;
};

/**
 * A dark drop with the kind's icon in pink, inside a broken ring: the mission marker on the map. In a fan on the map
 * the drop turns to point at the shared spot (`--pin-turn`), while the icon stays upright. The ring is white, or
 * the crew's colour with the crew's emblem on a corner, so the colour never has to tell the crews apart on its own.
 * A quest with a start or an end lights its ring like a loading bar: filling up to the start, running down to the end.
 * Your own quests are a light drop with a dark icon, so the pink ones are the quests left for you to hunt.
 */
export function QuestPin({ kind, label, done = false, time = 'open', progress = null, selected = false, onSelect, crew, mine = false }: Props) {
  const Icon = questKindIcons[kind];
  const Emblem = crew && crewEmblemIcons[crew.emblem];
  // The done green does not read on the light drop; there the faded pin and the check say it.
  const iconColour = mine
    ? time === 'open' || done
      ? 'text-night'
      : 'text-night-line'
    : done
      ? 'text-done'
      : time === 'open'
        ? 'text-accent'
        : 'text-on-night-muted';

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={label}
      aria-pressed={selected}
      className={`relative grid size-14 cursor-pointer place-items-center ${done || time === 'ended' ? 'opacity-60' : ''}`}
    >
      <svg viewBox="0 0 56 56" className="absolute inset-0" aria-hidden="true">
        {progress && !done ? (
          <>
            {/* A whole ring instead of a broken one, so it reads as a bar: a dark track and the lit part on top of it. */}
            <circle cx="28" cy="26" r="24" fill="none" className="stroke-night opacity-50" strokeWidth={4} />
            <circle
              cx="28"
              cy="26"
              r="24"
              fill="none"
              className={crew ? crewRings[crew.colour] : 'stroke-on-night'}
              strokeWidth={selected ? 5 : 4}
              strokeLinecap="round"
              pathLength={100}
              strokeDasharray={`${progress.fraction * 100} 100`}
              transform="rotate(-90 28 26)"
            />
          </>
        ) : (
          <circle
            cx="28"
            cy="26"
            r="24"
            fill="none"
            className={crew ? crewRings[crew.colour] : 'stroke-on-night'}
            strokeWidth={crew ? (selected ? 5 : 4) : selected ? 3.5 : 2.5}
            strokeDasharray="30 7.7"
            strokeLinecap="round"
          />
        )}
      </svg>
      <span
        aria-hidden="true"
        className={`relative -mt-1 grid size-9 rotate-[calc(var(--pin-turn,0deg)-45deg)] place-items-center rounded-[50%_50%_50%_0] ${mine ? 'bg-on-night' : 'bg-night'} shadow-[0_2px_6px_rgb(0_0_0/0.35)]`}
      >
        <span className={`rotate-[calc(45deg-var(--pin-turn,0deg))] ${iconColour}`}>
          {done ? <Check size={18} strokeWidth={3} /> : time === 'ended' ? <Hourglass size={18} strokeWidth={2.5} /> : <Icon size={18} strokeWidth={2.5} />}
        </span>
      </span>
      {crew && Emblem && (
        <span
          aria-hidden="true"
          data-testid="crew-emblem"
          className={`absolute -top-1 -right-1 grid size-6 place-items-center border-2 border-night text-night ${avatarBackgrounds[crew.colour]}`}
        >
          <Emblem size={14} strokeWidth={2.5} />
        </span>
      )}
    </button>
  );
}
