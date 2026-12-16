import { Car, Coffee, Flower, Footprints, Heart, House, ShoppingBasket, Star, Utensils, type LucideIcon } from 'lucide-react';
import { localized, type Localized } from '../i18n/locale';
import { QuestKind } from '../types/api';

export const questKinds = Object.values(QuestKind);

export const questKindIcons: Record<QuestKind, LucideIcon> = {
  Flowers: Flower,
  Coffee: Coffee,
  Food: Utensils,
  Groceries: ShoppingBasket,
  Pickup: Car,
  Home: House,
  Date: Heart,
  Walk: Footprints,
  Other: Star,
};

export const questKindNames: Record<QuestKind, Localized<string>> = {
  Flowers: localized({ en: 'Flowers', nl: 'Bloemen' }),
  Coffee: localized({ en: 'Coffee', nl: 'Koffie' }),
  Food: localized({ en: 'Food', nl: 'Eten' }),
  Groceries: localized({ en: 'Groceries', nl: 'Boodschappen' }),
  Pickup: localized({ en: 'Pick up', nl: 'Ophalen' }),
  Home: localized({ en: 'At home', nl: 'Thuis' }),
  Date: localized({ en: 'Date', nl: 'Date' }),
  Walk: localized({ en: 'Walk', nl: 'Wandelen' }),
  Other: localized({ en: 'Something else', nl: 'Iets anders' }),
};

/** The rewards a maker picks from; the API refuses any other number. */
export const questPoints = [10, 25, 50, 100] as const;
