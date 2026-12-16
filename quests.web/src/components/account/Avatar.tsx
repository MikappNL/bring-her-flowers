import { avatarBackgrounds, initial } from '../../lib/avatar';
import type { AvatarColour } from '../../types/api';

type Props = {
  name: string;
  colour: AvatarColour;
  emoji?: string | null;
  className?: string;
};

/** Someone's square: their emoji, or else the first letter of their name, on their colour. */
export function Avatar({ name, colour, emoji, className = 'size-11 text-2xl' }: Props) {
  return (
    <span aria-hidden="true" className={`title grid shrink-0 place-items-center text-on-accent ${avatarBackgrounds[colour]} ${className}`}>
      {emoji || initial(name)}
    </span>
  );
}
