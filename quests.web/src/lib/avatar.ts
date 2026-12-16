import type { AvatarColour } from '../types/api';

// Whole class names, so Tailwind finds them in the source.
export const avatarBackgrounds: Record<AvatarColour, string> = {
  Pink: 'bg-avatar-pink',
  Orange: 'bg-avatar-orange',
  Yellow: 'bg-avatar-yellow',
  Green: 'bg-avatar-green',
  Teal: 'bg-avatar-teal',
  Blue: 'bg-avatar-blue',
  Violet: 'bg-avatar-violet',
  Coral: 'bg-avatar-coral',
};

export function initial(name: string): string {
  // The first whole character, so a name that starts with an accented or non-Latin letter keeps it intact.
  const [first] = new Intl.Segmenter().segment(name.trim());
  return first?.segment.toLocaleUpperCase() ?? '?';
}
