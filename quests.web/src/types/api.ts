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
  /** Everything earned by completing quests. */
  points: number;
  /** Added with a code to keep the account; a guest has none. */
  email: string | null;
  /** Whether a quest made for them sends a mail to their address. */
  emailOnNewQuest: boolean;
  /** Whether codes from an authenticator app sign them in, next to mailed codes. */
  hasAuthenticator: boolean;
};

/** The secret for an authenticator app, as text to type over and as the link a QR code holds. */
export type AuthenticatorSetup = { secret: string; setupUri: string };

/** WebAuthn's options for the browser, and the sealed state to bring back with its answer. */
export type PasskeyOptions = { optionsJson: string; state: string };

export type Passkey = { id: string; name: string; createdOn: string; lastUsedOn: string | null };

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
  emailOnNewQuest?: boolean;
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
  crewId: string;
  /** Everyone in the crew sees it; invitees is then empty. */
  forWholeCrew: boolean;
  isMine: boolean;
  /** Only for the maker: the code in the quest's link. */
  shareCode: string | null;
  invitees: Person[];
  /** Whoever did it first; then it is done for everyone who sees it. */
  completedBy: Person | null;
  completedOn: string | null;
  createdOn: string;
  /** Everyone who sees it does it on their own and earns the points; completedBy then stays empty. */
  everyoneCompletes: boolean;
  /** Who did a quest that everyone does, first one first. */
  completions: Completion[];
  /** The person looking did it: the first one for a quest for one, or they themselves for a quest for everyone. */
  doneByMe: boolean;
  /** Anyone with the link or QR code may do it; completions then holds only the crew and the person looking. */
  isPublic: boolean;
  /** How many did it on their own, strangers included. */
  completionCount: number;
  /** Ticked off only near the pin, which the phone of whoever does it checks (`lib/atSpot.ts`). */
  onlyAtSpot: boolean;
  /** Whose home it is at: the pin is that home and follows it, and only people who see it exactly get the quest. */
  atHomeOf: Person | null;
  /** From when it can be done (UTC); before it, it shows but cannot be ticked off. Null: from the start. */
  startsOn: string | null;
  /** Until when it can be done (UTC); after it, it leaves the map of everyone but the maker. Null: never ends. */
  endsOn: string | null;
  /** Who said "Ik ben erbij" on an event (`lib/going.ts`), first one first. */
  going: Person[];
  /** The person looking said they are in. */
  goingByMe: boolean;
};

export type QuestTimes = { startsOn: string | null; endsOn: string | null };

export type Completion = { person: Person; completedOn: string };

export type InvitePreview = { title: string; kind: QuestKind; points: number; maker: Person; isPublic: boolean; startsOn: string | null; endsOn: string | null };

export type QuestRequest = {
  title: string;
  kind: QuestKind;
  description: string | null;
  latitude: number;
  longitude: number;
  address: string | null;
  points: number;
  /** People from the crew who see it; left out, a change keeps whoever sees it now. */
  inviteeIds?: string[];
  /** The crew it belongs to, fixed once made; left out, the first crew the maker joined (or a new one). */
  crewId?: string;
  forWholeCrew?: boolean;
  /** Only for a new quest: everyone does it on their own; fixed once made. */
  everyoneCompletes?: boolean;
  /** Anyone with the link or QR code may do it, each on their own; counts only for a new quest. */
  isPublic?: boolean;
  /** Ticked off only near the pin; the maker may change it later. Left out, a change keeps it as it is. */
  onlyAtSpot?: boolean;
  /** Only for a new quest: a friend whose home you see exactly; the pin goes on that home. */
  atHomeOf?: string;
  /** When it can be done; both null for always. Left out, a change keeps the times it has. */
  times?: QuestTimes;
};

export type CrewMember = Person & { points: number; isCaptain: boolean };

/** The avatar colours without pink, which is the app's accent and every quest's icon. */
export type CrewColour = Exclude<AvatarColour, 'Pink'>;
export const crewColours: CrewColour[] = ['Teal', 'Yellow', 'Violet', 'Orange', 'Blue', 'Green', 'Coral'];

export const CrewEmblem = {
  Star: 'Star',
  Flame: 'Flame',
  Bolt: 'Bolt',
  Anchor: 'Anchor',
  Heart: 'Heart',
  Crown: 'Crown',
  Leaf: 'Leaf',
  Paw: 'Paw',
  Rocket: 'Rocket',
  Music: 'Music',
  Trophy: 'Trophy',
  Gem: 'Gem',
} as const;
export type CrewEmblem = (typeof CrewEmblem)[keyof typeof CrewEmblem];

export type Crew = {
  id: string;
  name: string;
  isCaptain: boolean;
  /** The code in the crew's link; everyone in the crew may share it. */
  joinCode: string;
  /** By points earned in this crew, most first. */
  members: CrewMember[];
  /** Its colour on its quests and card, and the sign beside its quests; the captain picks them. */
  colour: CrewColour;
  emblem: CrewEmblem;
  /** A place on the map only the crew sees; its captain puts it there. */
  hangout: { latitude: number; longitude: number } | null;
};

export type CrewInvitePreview = { name: string; captain: Person; memberCount: number };

/** Counts for the admin only, never who someone is. questsDone counts every completion. */
export type AdminStats = {
  people: number;
  withEmail: number;
  newThisWeek: number;
  activeThisWeek: number;
  crews: number;
  quests: number;
  questsDone: number;
  friendships: number;
  sharedHomes: number;
};

export type Friend = Person & { points: number };

/** Someone who asked; crewName is a crew the two share, so you know where they come from. */
export type FriendRequest = { id: string; from: Person; crewName: string | null };

/** Everything on the Friends tab. `asked` holds whom you asked, also when they said no: that is never shown. */
export type Friends = { friends: Friend[]; requests: FriendRequest[]; asked: string[]; blocked: Person[] };

export type FriendLink = { code: string; expiresOn: string };
export type FriendLinkPreview = { from: Person };

/** A friend (exactly or roughly) or a crew (roughly only) that sees your home. */
export type HomeShare = { friendId: string | null; crewId: string | null; exact: boolean };

/** Your home as the server knows it: only while someone sees it, so without shares the place is null. */
export type OwnHome = { latitude: number | null; longitude: number | null; shares: HomeShare[]; askAgain: boolean };

/** Someone else's home you may see; seen roughly, the place is the middle of a circle, never the home itself. */
export type SharedHome = { owner: Person; exact: boolean; latitude: number; longitude: number; radiusMetres: number | null };
