import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, ChevronRight, MapPin, Plus, UserPlus, X } from 'lucide-react';
import { createCrew, removeFromCrew, removeHangout, renameCrew } from '../../api/crews';
import { askFriend } from '../../api/friends';
import { crewsKey, useCrews } from '../../hooks/useCrews';
import { friendsKey, useFriends } from '../../hooks/useFriends';
import { questsKey } from '../../hooks/useQuests';
import { localized, useText } from '../../i18n/locale';
import { standings } from '../../lib/leaderboard';
import type { Crew, Friend, Friends } from '../../types/api';
import { crewLines } from '../../lib/crewLook';
import { hangoutTier, nextHangoutTier } from '../../lib/hangout';
import { Avatar } from '../account/Avatar';
import { CrewLookPicker } from './CrewLookPicker';
import { CrewMark } from './CrewMark';
import { HangoutIcon } from './HangoutIcon';
import { FriendPage } from '../friends/FriendPage';
import { FriendsTab } from '../friends/FriendsTab';
import { ShareButton } from '../quests/ShareButton';
import { InviteSomeone } from './InviteSomeone';
import { Button } from '../ui/Button';
import { FormError } from '../ui/FormError';
import { Sheet } from '../ui/Sheet';
import { TextField } from '../ui/TextField';

const texts = {
  title: localized({ en: 'People', nl: 'Mensen' }),
  crews: localized({ en: 'Crews', nl: 'Crews' }),
  friends: localized({ en: 'Friends', nl: 'Vrienden' }),
  allCrews: localized({ en: 'All crews', nl: 'Alle crews' }),
  allFriends: localized({ en: 'All friends', nl: 'Alle vrienden' }),
  ask: localized({ en: 'Ask {name} to be friends', nl: 'Vraag {name} als vriend' }),
  asked: localized({ en: '{name}: asked', nl: '{name}: gevraagd' }),
  lead: localized({
    en: 'A crew is a group that sends each other quests: family, friends, work.',
    nl: 'Een crew is een groep die elkaar quests stuurt: familie, vrienden, werk.',
  }),
  none: localized({
    en: 'You are in no crew yet. Make one, or make a quest and share it.',
    nl: 'Je zit nog in geen crew. Maak er een, of maak een quest en deel die.',
  }),
  members: localized({ en: '{count} people', nl: '{count} mensen' }),
  member: localized({ en: '1 person', nl: '1 persoon' }),
  youLead: localized({ en: 'you are captain', nl: 'jij bent kapitein' }),
  captain: localized({ en: 'Captain', nl: 'Kapitein' }),
  share: localized({ en: 'Share the link', nl: 'Deel de link' }),
  shareHint: localized({ en: 'Whoever opens it joins this crew.', nl: 'Wie hem opent, komt in deze crew.' }),
  board: localized({ en: 'Leaderboard', nl: 'Ranglijst' }),
  points: localized({ en: '{points} pts', nl: '{points} ptn' }),
  place: localized({ en: 'Place {place}', nl: 'Plek {place}' }),
  you: localized({ en: '(you)', nl: '(jij)' }),
  rename: localized({ en: 'Rename', nl: 'Naam wijzigen' }),
  look: localized({ en: 'Colour and emblem', nl: 'Kleur en embleem' }),
  hangout: localized({ en: 'Hangout', nl: 'Hangout' }),
  placeHangout: localized({ en: 'Put a hangout on the map', nl: 'Zet een hangout op de kaart' }),
  hangoutHint: localized({
    en: 'A place only your crew sees. It grows with the crew, from a camp to a penthouse.',
    nl: 'Een plek die alleen je crew ziet. Hij groeit mee met de crew, van kamp tot penthouse.',
  }),
  grows: localized({ en: 'At {count} people it becomes a {tier}.', nl: 'Bij {count} mensen wordt het een {tier}.' }),
  top: localized({ en: 'The biggest there is.', nl: 'Groter wordt hij niet.' }),
  move: localized({ en: 'Move', nl: 'Verplaatsen' }),
  takeAway: localized({ en: 'Take away', nl: 'Weghalen' }),
  name: localized({ en: 'Name of the crew', nl: 'Naam van de crew' }),
  save: localized({ en: 'Save', nl: 'Opslaan' }),
  cancel: localized({ en: 'Cancel', nl: 'Annuleren' }),
  remove: localized({ en: 'Remove {name}', nl: 'Haal {name} weg' }),
  sureRemove: localized({ en: 'Yes, remove {name}', nl: 'Ja, haal {name} weg' }),
  leave: localized({ en: 'Leave this crew', nl: 'Deze crew verlaten' }),
  sureLeave: localized({ en: 'Yes, leave {crew}', nl: 'Ja, verlaat {crew}' }),
  goesWith: localized({
    en: 'The quests {name} made in this crew go with them. Points earned stay.',
    nl: 'De quests die {name} in deze crew maakte, gaan mee. Verdiende punten blijven.',
  }),
  goesWithYou: localized({
    en: 'Your quests in this crew go with you. Points you earned stay yours.',
    nl: 'Je quests in deze crew gaan mee. Punten die je verdiende, blijven van jou.',
  }),
  lastOne: localized({
    en: 'You are the last one in {crew}: the crew and its quests go. Points you earned stay yours.',
    nl: 'Je bent de laatste in {crew}: de crew en de quests erin verdwijnen. Punten die je verdiende, blijven van jou.',
  }),
  newCrew: localized({ en: 'New crew', nl: 'Nieuwe crew' }),
  newPlaceholder: localized({ en: 'Family', nl: 'Familie' }),
  make: localized({ en: 'Make the crew', nl: 'Maak de crew' }),
};

type Props = {
  meId: string;
  meName: string;
  /** The crew the map shows opens at once; without one, the overview of every crew. */
  openCrewId: string | null;
  /** A tapped notification about a friend request opens the friends instead. */
  startOnFriends?: boolean;
  onClose: () => void;
  /** The captain chooses the hangout's place on the map, so the sheet makes way for it. */
  onPlaceHangout: (crewId: string) => void;
  /** A quest for a friend: the crew it goes to is ready, so the map takes over to pick the place. */
  onQuestFor: (crew: Crew, friend: Friend) => void;
};

/**
 * Everyone someone plays with: their crews, each a card that opens its page with link, leaderboard and actions, and
 * their friends, each opening a page with a quest for them.
 */
export function CrewsSheet({ meId, meName, openCrewId, startOnFriends = false, onClose, onPlaceHangout, onQuestFor }: Props) {
  const t = useText();
  const crews = useCrews();
  const [tab, setTab] = useState<'crews' | 'friends'>(startOnFriends ? 'friends' : 'crews');
  const [openId, setOpenId] = useState(startOnFriends ? null : openCrewId);
  const [friend, setFriend] = useState<Friend | null>(null);
  const open = crews.data?.find((crew) => crew.id === openId);

  if (open) {
    return (
      <Sheet title={open.name} onClose={onClose} back={{ label: t(texts.allCrews), onBack: () => setOpenId(null) }}>
        <CrewPage crew={open} meId={meId} onLeft={() => setOpenId(null)} onPlaceHangout={() => onPlaceHangout(open.id)} />
      </Sheet>
    );
  }

  if (friend) {
    return (
      <Sheet title={friend.name} onClose={onClose} back={{ label: t(texts.allFriends), onBack: () => setFriend(null) }}>
        <FriendPage friend={friend} onQuestFor={onQuestFor} onGone={() => setFriend(null)} />
      </Sheet>
    );
  }

  return (
    <Sheet title={t(texts.title)} onClose={onClose}>
      <div role="tablist" className="mb-4 grid grid-cols-2 border-b border-night-line">
        {(['crews', 'friends'] as const).map((option) => (
          <button
            key={option}
            type="button"
            role="tab"
            aria-selected={tab === option}
            onClick={() => setTab(option)}
            className={`title -mb-px min-h-11 cursor-pointer border-b-2 text-xl ${tab === option ? 'border-accent text-on-night' : 'border-transparent text-on-night-muted hover:text-on-night'}`}
          >
            {t(texts[option])}
          </button>
        ))}
      </div>
      {tab === 'friends' ? <FriendsTab onOpen={setFriend} /> : <CrewsTab meName={meName} crews={crews} onOpen={setOpenId} />}
    </Sheet>
  );
}

function CrewsTab({ meName, crews, onOpen }: { meName: string; crews: ReturnType<typeof useCrews>; onOpen: (id: string) => void }) {
  const t = useText();
  return (
    <>
      <p className="text-[15px] text-on-night-muted">{t(texts.lead)}</p>
      {crews.data?.length === 0 && <p className="mt-4">{t(texts.none)}</p>}
      <ul className="mt-4 flex flex-col gap-3">
        {crews.data?.map((crew) => (
          <li key={crew.id}>
            <CrewCard crew={crew} onOpen={() => onOpen(crew.id)} />
          </li>
        ))}
      </ul>
      <FormError error={crews.error} />
      <div className="mt-4 flex flex-col">
        <InviteSomeone meName={meName} />
        <NewCrew />
      </div>
    </>
  );
}

const shownFaces = 5;

function CrewCard({ crew, onOpen }: { crew: Crew; onOpen: () => void }) {
  const t = useText();
  const count = crew.members.length === 1 ? t(texts.member) : t(texts.members).replace('{count}', String(crew.members.length));
  const more = crew.members.length - shownFaces;

  return (
    <button
      type="button"
      onClick={onOpen}
      className={`flex w-full cursor-pointer items-center gap-3 border-t-4 bg-night-raised p-4 text-left hover:bg-night-line/60 ${crewLines[crew.colour]}`}
    >
      <span className="flex min-w-0 flex-1 flex-col gap-2">
        <span className="flex items-center gap-2.5">
          <CrewMark look={crew} />
          <span className="title min-w-0 text-2xl break-words">{crew.name}</span>
        </span>
        <span className="flex items-center gap-3">
          <span className="flex -space-x-1.5" aria-hidden="true">
            {crew.members.slice(0, shownFaces).map((member) => (
              <Avatar key={member.id} name={member.name} colour={member.colour} emoji={member.emoji} className="size-8 text-lg ring-2 ring-night-raised" />
            ))}
          </span>
          <span className="text-[15px] text-on-night-muted">
            {more > 0 && `+${more} · `}
            {count}
            {crew.isCaptain && ` · ${t(texts.youLead)}`}
          </span>
        </span>
      </span>
      <ChevronRight size={22} aria-hidden="true" className="shrink-0 text-on-night-muted" />
    </button>
  );
}

function NewCrew() {
  const t = useText();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');

  const create = useMutation({
    mutationFn: createCrew,
    onSuccess: async () => {
      setName('');
      setOpen(false);
      await queryClient.invalidateQueries({ queryKey: crewsKey });
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    create.mutate(name);
  }

  if (!open) {
    return (
      <Button variant="quiet" className="-ml-2 inline-flex items-center gap-2 self-start" onClick={() => setOpen(true)}>
        <Plus size={18} aria-hidden="true" />
        {t(texts.newCrew)}
      </Button>
    );
  }

  return (
    <form onSubmit={submit} className="mt-2 flex flex-col gap-3">
      <TextField label={t(texts.name)} placeholder={t(texts.newPlaceholder)} value={name} onChange={(event) => setName(event.target.value)} maxLength={30} required autoFocus />
      <FormError error={create.error} />
      <Button type="submit" disabled={create.isPending}>
        {t(texts.make)}
      </Button>
      <Button variant="quiet" onClick={() => setOpen(false)}>
        {t(texts.cancel)}
      </Button>
    </form>
  );
}

function CrewPage({ crew, meId, onLeft, onPlaceHangout }: { crew: Crew; meId: string; onLeft: () => void; onPlaceHangout: () => void }) {
  const t = useText();
  const queryClient = useQueryClient();
  const [renaming, setRenaming] = useState(false);
  const [styling, setStyling] = useState(false);
  const [newName, setNewName] = useState(crew.name);
  const [confirming, setConfirming] = useState<string | null>(null);
  const alone = crew.members.length === 1;
  const friends = useFriends();

  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: crewsKey }),
      queryClient.invalidateQueries({ queryKey: questsKey }),
    ]);
  }

  const rename = useMutation({
    mutationFn: (name: string) => renameCrew(crew.id, name),
    onSuccess: async () => {
      setRenaming(false);
      await refresh();
    },
  });

  const remove = useMutation({
    mutationFn: (memberId: string) => removeFromCrew(crew.id, memberId),
    onSuccess: async (_, memberId) => {
      setConfirming(null);
      if (memberId === meId) onLeft();
      await refresh();
    },
  });

  return (
    <div className="flex flex-col">
      <p className="-mt-2 flex items-center gap-2 text-[15px] text-on-night-muted">
        <CrewMark look={crew} className="size-6" iconSize={14} />
        {alone ? t(texts.member) : t(texts.members).replace('{count}', String(crew.members.length))}
      </p>

      <div className="mt-4 flex flex-col">
        <ShareButton kind="crew" title={crew.name} code={crew.joinCode} variant="primary" label={t(texts.share)} />
        <p className="mt-1 text-[15px] text-on-night-muted">{t(texts.shareHint)}</p>
      </div>

      <section className="mt-6 bg-night-raised p-4">
        <h3 id={`board-${crew.id}`} className="title text-xl">
          {t(texts.board)}
        </h3>
        <ol aria-labelledby={`board-${crew.id}`} className="mt-2 flex flex-col gap-1">
          {standings(crew.members).map((member) => (
            <li key={member.id} className="flex flex-wrap items-center gap-3 py-1">
              <span className={`title w-6 shrink-0 text-center text-xl tabular-nums ${member.place === 1 ? 'text-accent' : 'text-on-night-muted'}`}>
                {member.place !== null && (
                  <>
                    <span aria-hidden="true">{member.place}</span>
                    <span className="sr-only">{t(texts.place).replace('{place}', String(member.place))}</span>
                  </>
                )}
              </span>
              <Avatar name={member.name} colour={member.colour} emoji={member.emoji} className="size-9 text-xl" />
              <span className="min-w-0 flex-1 break-words">
                {member.name} {member.id === meId && <span className="text-on-night-muted">{t(texts.you)}</span>}
                {member.isCaptain && <span className="block text-[15px] text-on-night-muted">{t(texts.captain)}</span>}
              </span>
              <span className="font-semibold tabular-nums">{t(texts.points).replace('{points}', String(member.points))}</span>
              {member.id !== meId && friends.data && <AskFriend id={member.id} name={member.name} friends={friends.data} />}
              {crew.isCaptain && member.id !== meId && (
                <button
                  type="button"
                  onClick={() => setConfirming(confirming === member.id ? null : member.id)}
                  aria-label={t(texts.remove).replace('{name}', member.name)}
                  aria-expanded={confirming === member.id}
                  className="-mr-2 grid size-11 shrink-0 cursor-pointer place-items-center text-on-night-muted hover:text-on-night"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              )}
              {confirming === member.id && member.id !== meId && (
                <div className="basis-full pl-9">
                  <p className="text-[15px] text-on-night-muted">{t(texts.goesWith).replace('{name}', member.name)}</p>
                  <Button variant="quiet" className="-ml-2" onClick={() => remove.mutate(member.id)} disabled={remove.isPending}>
                    {t(texts.sureRemove).replace('{name}', member.name)}
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ol>
      </section>
      <FormError error={remove.error} />

      <Hangout crew={crew} onPlace={onPlaceHangout} onRefresh={refresh} />

      <div className="mt-6 flex flex-col">
        {renaming ? (
          <form
            className="flex flex-col gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              rename.mutate(newName);
            }}
          >
            <TextField label={t(texts.name)} value={newName} onChange={(event) => setNewName(event.target.value)} maxLength={30} required autoFocus />
            <FormError error={rename.error} />
            <div className="-ml-2 flex gap-2">
              <Button variant="quiet" type="submit" disabled={rename.isPending}>
                {t(texts.save)}
              </Button>
              <Button variant="quiet" onClick={() => setRenaming(false)}>
                {t(texts.cancel)}
              </Button>
            </div>
          </form>
        ) : styling ? (
          <CrewLookPicker crew={crew} onDone={() => setStyling(false)} />
        ) : (
          crew.isCaptain && (
            <>
              <Button variant="quiet" className="-ml-2 self-start" onClick={() => setStyling(true)}>
                {t(texts.look)}
              </Button>
              <Button variant="quiet" className="-ml-2 self-start" onClick={() => setRenaming(true)}>
                {t(texts.rename)}
              </Button>
            </>
          )
        )}
        {confirming === meId ? (
          <div role="alert" className="mt-2">
            <p className="text-[15px]">{alone ? t(texts.lastOne).replace('{crew}', crew.name) : t(texts.goesWithYou)}</p>
            <Button variant="quiet" className="-ml-2" onClick={() => remove.mutate(meId)} disabled={remove.isPending}>
              {t(texts.sureLeave).replace('{crew}', crew.name)}
            </Button>
          </div>
        ) : (
          <Button variant="quiet" className="-ml-2 self-start" onClick={() => setConfirming(meId)}>
            {t(texts.leave)}
          </Button>
        )}
      </div>
    </div>
  );
}

function Hangout({ crew, onPlace, onRefresh }: { crew: Crew; onPlace: () => void; onRefresh: () => Promise<void> }) {
  const t = useText();
  const tier = hangoutTier(crew.members.length);
  const next = nextHangoutTier(crew.members.length);

  const takeAway = useMutation({
    mutationFn: () => removeHangout(crew.id),
    onSuccess: onRefresh,
  });

  if (!crew.hangout) {
    if (!crew.isCaptain) return null;
    return (
      <div className="mt-4">
        <Button variant="quiet" className="-ml-2 inline-flex items-center gap-2" onClick={onPlace}>
          <MapPin size={18} aria-hidden="true" />
          {t(texts.placeHangout)}
        </Button>
        <p className="text-[15px] text-on-night-muted">{t(texts.hangoutHint)}</p>
      </div>
    );
  }

  return (
    <section className="mt-4 bg-night-raised p-4">
      <h3 className="title text-xl">{t(texts.hangout)}</h3>
      <div className="mt-2 flex items-center gap-3">
        <span className={`grid size-12 shrink-0 place-items-center border-t-4 bg-night ${crewLines[crew.colour]}`}>
          <HangoutIcon tier={tier.id} colour={crew.colour} size={38} />
        </span>
        <span className="flex flex-col">
          <span className="font-semibold">{t(tier.name)}</span>
          <span className="text-[15px] text-on-night-muted">
            {next ? t(texts.grows).replace('{count}', String(next.from)).replace('{tier}', t(next.name).toLocaleLowerCase()) : t(texts.top)}
          </span>
        </span>
      </div>
      {crew.isCaptain && (
        <div className="mt-2 -ml-2 flex gap-2">
          <Button variant="quiet" onClick={onPlace}>
            {t(texts.move)}
          </Button>
          <Button variant="quiet" onClick={() => takeAway.mutate()} disabled={takeAway.isPending}>
            {t(texts.takeAway)}
          </Button>
        </div>
      )}
      <FormError error={takeAway.error} />
    </section>
  );
}

/** Ask a crew mate to be friends; once asked it stays asked, also when they said no, which is never shown. */
function AskFriend({ id, name, friends }: { id: string; name: string; friends: Friends }) {
  const t = useText();
  const queryClient = useQueryClient();
  const ask = useMutation({
    mutationFn: () => askFriend(id),
    onSuccess: () => queryClient.setQueryData<Friends>(friendsKey, (old) => old && { ...old, asked: [...old.asked, id] }),
  });

  if (friends.friends.some((friend) => friend.id === id) || friends.blocked.some((person) => person.id === id)) return null;
  const asked = friends.asked.includes(id);

  return (
    <button
      type="button"
      onClick={() => ask.mutate()}
      disabled={asked || ask.isPending}
      aria-label={t(asked ? texts.asked : texts.ask).replace('{name}', name)}
      title={t(asked ? texts.asked : texts.ask).replace('{name}', name)}
      className="-mr-2 grid size-11 shrink-0 cursor-pointer place-items-center text-on-night-muted hover:text-on-night disabled:cursor-default disabled:hover:text-on-night-muted"
    >
      {asked ? <Check size={18} aria-hidden="true" /> : <UserPlus size={18} aria-hidden="true" />}
    </button>
  );
}
