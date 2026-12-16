import { Car, Coffee, Flower, Footprints, Heart, House, ShoppingBasket, Star, Utensils, type LucideIcon } from 'lucide-react';
import { localized, type Localized } from '../i18n/locale';

/** What a quest asks, with the icon its pin and card show. The API keeps the same names. */
export const questKinds = ['flowers', 'coffee', 'food', 'groceries', 'pickup', 'home', 'date', 'walk', 'other'] as const;
export type QuestKind = (typeof questKinds)[number];

export const questKindIcons: Record<QuestKind, LucideIcon> = {
  flowers: Flower,
  coffee: Coffee,
  food: Utensils,
  groceries: ShoppingBasket,
  pickup: Car,
  home: House,
  date: Heart,
  walk: Footprints,
  other: Star,
};

export const questKindNames: Record<QuestKind, Localized<string>> = {
  flowers: localized({ en: 'Flowers', nl: 'Bloemen' }),
  coffee: localized({ en: 'Coffee', nl: 'Koffie' }),
  food: localized({ en: 'Food', nl: 'Eten' }),
  groceries: localized({ en: 'Groceries', nl: 'Boodschappen' }),
  pickup: localized({ en: 'Pick up', nl: 'Ophalen' }),
  home: localized({ en: 'At home', nl: 'Thuis' }),
  date: localized({ en: 'Date', nl: 'Date' }),
  walk: localized({ en: 'Walk', nl: 'Wandelen' }),
  other: localized({ en: 'Something else', nl: 'Iets anders' }),
};
