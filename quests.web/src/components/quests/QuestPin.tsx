import { Check } from 'lucide-react';
import { questKindIcons } from '../../lib/questKinds';
import type { QuestKind } from '../../types/api';

type Props = {
  kind: QuestKind;
  label: string;
  done?: boolean;
  selected?: boolean;
  onSelect?: () => void;
};

/** A dark drop with the kind's icon in pink, inside a broken white ring: the mission marker on the map. */
export function QuestPin({ kind, label, done = false, selected = false, onSelect }: Props) {
  const Icon = questKindIcons[kind];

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
          className="stroke-on-night"
          strokeWidth={selected ? 3.5 : 2.5}
          strokeDasharray="30 7.7"
          strokeLinecap="round"
        />
      </svg>
      <span
        aria-hidden="true"
        className="relative -mt-1 grid size-9 place-items-center rounded-[50%_50%_50%_0] bg-night -rotate-45 shadow-[0_2px_6px_rgb(0_0_0/0.35)]"
      >
        <span className={`rotate-45 ${done ? 'text-done' : 'text-accent'}`}>
          {done ? <Check size={18} strokeWidth={3} /> : <Icon size={18} strokeWidth={2.5} />}
        </span>
      </span>
    </button>
  );
}
