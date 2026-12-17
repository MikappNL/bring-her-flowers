import { Check } from 'lucide-react';
import { avatarBackgrounds } from '../../lib/avatar';
import { crewEmblemIcons, crewRings, type CrewLook } from '../../lib/crewLook';
import { questKindIcons } from '../../lib/questKinds';
import type { QuestKind } from '../../types/api';

type Props = {
  kind: QuestKind;
  label: string;
  done?: boolean;
  selected?: boolean;
  onSelect?: () => void;
  /** The quest's crew, for someone in several: its colour on the ring and its emblem on a corner. */
  crew?: CrewLook;
};

/**
 * A dark drop with the kind's icon in pink, inside a broken ring: the mission marker on the map. In a fan on the map
 * the drop turns to point at the shared spot (`--pin-turn`), while the icon stays upright. The ring is white, or
 * the crew's colour with the crew's emblem on a corner, so the colour never has to tell the crews apart on its own.
 */
export function QuestPin({ kind, label, done = false, selected = false, onSelect, crew }: Props) {
  const Icon = questKindIcons[kind];
  const Emblem = crew && crewEmblemIcons[crew.emblem];

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={label}
      aria-pressed={selected}
      className={`relative grid size-14 cursor-pointer place-items-center ${done ? 'opacity-60' : ''}`}
    >
      <svg viewBox="0 0 56 56" className="absolute inset-0" aria-hidden="true">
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
      </svg>
      <span
        aria-hidden="true"
        className="relative -mt-1 grid size-9 rotate-[calc(var(--pin-turn,0deg)-45deg)] place-items-center rounded-[50%_50%_50%_0] bg-night shadow-[0_2px_6px_rgb(0_0_0/0.35)]"
      >
        <span className={`rotate-[calc(45deg-var(--pin-turn,0deg))] ${done ? 'text-done' : 'text-accent'}`}>
          {done ? <Check size={18} strokeWidth={3} /> : <Icon size={18} strokeWidth={2.5} />}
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
