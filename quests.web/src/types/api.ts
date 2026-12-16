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
