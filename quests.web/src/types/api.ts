// Mirrors the C# records in Quests.Server/Models. Enums use the object-const pattern (erasableSyntaxOnly rules out TS enums).

export const AvatarColour = {
  Pink: 'Pink',
  Orange: 'Orange',
  Yellow: 'Yellow',
  Green: 'Green',
  Teal: 'Teal',
  Blue: 'Blue',
  Violet: 'Violet',
  Coral: 'Coral',
} as const;
export type AvatarColour = (typeof AvatarColour)[keyof typeof AvatarColour];

export const Language = { En: 'En', Nl: 'Nl' } as const;
export type Language = (typeof Language)[keyof typeof Language];

export type Me = {
  id: string;
  name: string;
  colour: AvatarColour;
  emoji: string | null;
  language: Language;
  hideCompleted: boolean;
};

export type SessionResult = { key: string; me: Me };

export type StartAsGuestRequest = { name: string; colour: AvatarColour; language: Language };

export type UpdateMeRequest = {
  name?: string;
  colour?: AvatarColour;
  /** With setEmoji: an emoji, or '' to go back to the first letter of the name. */
  emoji?: string;
  setEmoji?: boolean;
  language?: Language;
  hideCompleted?: boolean;
};

export const QuestKind = {
  Flowers: 'Flowers',
  Coffee: 'Coffee',
  Food: 'Food',
  Groceries: 'Groceries',
  Pickup: 'Pickup',
  Home: 'Home',
  Date: 'Date',
  Walk: 'Walk',
  Other: 'Other',
} as const;
export type QuestKind = (typeof QuestKind)[keyof typeof QuestKind];

export type Person = { id: string; name: string; colour: AvatarColour; emoji: string | null };

export type Quest = {
  id: string;
  title: string;
  kind: QuestKind;
  description: string | null;
  latitude: number;
  longitude: number;
  address: string | null;
  points: number;
  maker: Person;
  isMine: boolean;
  createdOn: string;
};

export type QuestRequest = {
  title: string;
  kind: QuestKind;
  description: string | null;
  latitude: number;
  longitude: number;
  address: string | null;
  points: number;
};
