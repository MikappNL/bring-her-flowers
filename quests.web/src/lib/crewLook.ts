import { Anchor, Crown, Flame, Gem, Heart, Leaf, Music, PawPrint, Rocket, Star, Trophy, Zap, type LucideIcon } from 'lucide-react';
import { localized, type Localized } from '../i18n/locale';
import type { CrewColour, CrewEmblem } from '../types/api';

export type CrewLook = { colour: CrewColour; emblem: CrewEmblem };

export const crewEmblemIcons: Record<CrewEmblem, LucideIcon> = {
  Star,
  Flame,
  Bolt: Zap,
  Anchor,
  Heart,
  Crown,
  Leaf,
  Paw: PawPrint,
  Rocket,
  Music,
  Trophy,
  Gem,
};

export const crewEmblemNames: Record<CrewEmblem, Localized<string>> = {
  Star: localized({ en: 'Star', nl: 'Ster' }),
  Flame: localized({ en: 'Flame', nl: 'Vuur' }),
  Bolt: localized({ en: 'Lightning', nl: 'Bliksem' }),
  Anchor: localized({ en: 'Anchor', nl: 'Anker' }),
  Heart: localized({ en: 'Heart', nl: 'Hart' }),
  Crown: localized({ en: 'Crown', nl: 'Kroon' }),
  Leaf: localized({ en: 'Leaf', nl: 'Blad' }),
  Paw: localized({ en: 'Paw', nl: 'Poot' }),
  Rocket: localized({ en: 'Rocket', nl: 'Raket' }),
  Music: localized({ en: 'Music', nl: 'Muziek' }),
  Trophy: localized({ en: 'Trophy', nl: 'Beker' }),
  Gem: localized({ en: 'Gem', nl: 'Diamant' }),
};

export const crewColourNames: Record<CrewColour, Localized<string>> = {
  Teal: localized({ en: 'Teal', nl: 'Turquoise' }),
  Yellow: localized({ en: 'Yellow', nl: 'Geel' }),
  Violet: localized({ en: 'Violet', nl: 'Paars' }),
  Orange: localized({ en: 'Orange', nl: 'Oranje' }),
  Blue: localized({ en: 'Blue', nl: 'Blauw' }),
  Green: localized({ en: 'Green', nl: 'Groen' }),
  Coral: localized({ en: 'Coral', nl: 'Koraal' }),
};

// Whole class names, so Tailwind finds them in the source. A crew's colours are the avatar tokens without pink.
export const crewRings: Record<CrewColour, string> = {
  Teal: 'stroke-avatar-teal',
  Yellow: 'stroke-avatar-yellow',
  Violet: 'stroke-avatar-violet',
  Orange: 'stroke-avatar-orange',
  Blue: 'stroke-avatar-blue',
  Green: 'stroke-avatar-green',
  Coral: 'stroke-avatar-coral',
};

export const crewFills: Record<CrewColour, string> = {
  Teal: 'fill-avatar-teal',
  Yellow: 'fill-avatar-yellow',
  Violet: 'fill-avatar-violet',
  Orange: 'fill-avatar-orange',
  Blue: 'fill-avatar-blue',
  Green: 'fill-avatar-green',
  Coral: 'fill-avatar-coral',
};

export const crewLines: Record<CrewColour, string> = {
  Teal: 'border-avatar-teal',
  Yellow: 'border-avatar-yellow',
  Violet: 'border-avatar-violet',
  Orange: 'border-avatar-orange',
  Blue: 'border-avatar-blue',
  Green: 'border-avatar-green',
  Coral: 'border-avatar-coral',
};

/**
 * The look of each crew's quests on the map. With one crew every quest is from it, so a mark would only add clutter:
 * the marks start once someone is in two.
 */
export function crewLooks(crews: { id: string; colour: CrewColour; emblem: CrewEmblem }[]): Map<string, CrewLook> {
  if (crews.length < 2) return new Map();
  return new Map(crews.map((crew) => [crew.id, { colour: crew.colour, emblem: crew.emblem }]));
}
