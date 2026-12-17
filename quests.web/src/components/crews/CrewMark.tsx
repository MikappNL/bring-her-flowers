import { avatarBackgrounds } from '../../lib/avatar';
import { crewEmblemIcons, type CrewLook } from '../../lib/crewLook';

/** A crew's emblem on its colour: the same square that sits on the corner of its quests on the map. */
export function CrewMark({ look, className = 'size-8', iconSize = 18 }: { look: CrewLook; className?: string; iconSize?: number }) {
  const Emblem = crewEmblemIcons[look.emblem];
  return (
    <span aria-hidden="true" className={`grid shrink-0 place-items-center text-night ${avatarBackgrounds[look.colour]} ${className}`}>
      <Emblem size={iconSize} strokeWidth={2.5} />
    </span>
  );
}
