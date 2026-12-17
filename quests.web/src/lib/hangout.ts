import { localized, type Localized } from '../i18n/locale';

export type HangoutTierId = 'Camp' | 'Caravan' | 'Clubhouse' | 'Flat' | 'Tower' | 'Penthouse';

type HangoutTier = {
  id: HangoutTierId;
  /** The fewest members a crew needs for it. */
  from: number;
  name: Localized<string>;
  /** The side of its square on the map, in pixels. */
  size: number;
};

// Most crews are a handful of people, so the first steps lie close together: a crew sees its hangout grow early.
const tiers: HangoutTier[] = [
  { id: 'Camp', from: 1, name: localized({ en: 'Camp', nl: 'Kamp' }), size: 44 },
  { id: 'Caravan', from: 2, name: localized({ en: 'Caravan', nl: 'Caravan' }), size: 48 },
  { id: 'Clubhouse', from: 4, name: localized({ en: 'Clubhouse', nl: 'Clubhuis' }), size: 52 },
  { id: 'Flat', from: 7, name: localized({ en: 'Flat', nl: 'Flat' }), size: 56 },
  { id: 'Tower', from: 12, name: localized({ en: 'Tower', nl: 'Toren' }), size: 60 },
  { id: 'Penthouse', from: 20, name: localized({ en: 'Penthouse', nl: 'Penthouse' }), size: 64 },
];

/** What a crew's hangout looks like on the map: it grows with the crew, from a camp to a penthouse. */
export function hangoutTier(members: number): HangoutTier {
  return tiers.findLast((tier) => members >= tier.from) ?? tiers[0];
}

/** The step a crew grows into next, or null at the top. */
export function nextHangoutTier(members: number): HangoutTier | null {
  return tiers.find((tier) => tier.from > members) ?? null;
}
