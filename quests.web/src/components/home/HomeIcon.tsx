import type { AvatarColour } from '../../types/api';

// Whole class names, so Tailwind finds them in the source.
const fills: Record<AvatarColour, string> = {
  Pink: 'fill-avatar-pink',
  Orange: 'fill-avatar-orange',
  Yellow: 'fill-avatar-yellow',
  Green: 'fill-avatar-green',
  Teal: 'fill-avatar-teal',
  Blue: 'fill-avatar-blue',
  Violet: 'fill-avatar-violet',
  Coral: 'fill-avatar-coral',
};

/**
 * Someone's home as our own flat drawing: a white house on night blue with its door and window in their colour.
 * No flag or flame, so it never looks like a step of a crew's hangout. Drawn on a 48 grid like the hangouts.
 */
export function HomeIcon({ colour, size, locked }: { colour: AvatarColour; size: number; locked: boolean }) {
  const own = fills[colour];
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
      <polygon points="5,24 24,8 43,24" className="fill-on-night" />
      <rect x="10" y="23" width="28" height="19" className="fill-on-night" />
      <rect x="31" y="11" width="5" height="9" className="fill-on-night" />
      <rect x="14" y="27" width="8" height="7" className={own} />
      <rect x="26" y="29" width="7" height="13" className={own} />
      {locked && (
        <>
          <rect x="33" y="33" width="15" height="15" className="fill-night" />
          <path d="M37.5 39v-2.5a3 3 0 0 1 6 0V39" className="fill-none stroke-on-night" strokeWidth={1.8} />
          <rect x="36" y="39" width="9" height="7" className="fill-on-night" />
        </>
      )}
    </svg>
  );
}
