import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronDown } from 'lucide-react';
import { createCrew, removeFromCrew, renameCrew } from '../../api/crews';
import { crewsKey, useCrews } from '../../hooks/useCrews';
import { questsKey } from '../../hooks/useQuests';
import { localized, useText } from '../../i18n/locale';
import { standings } from '../../lib/leaderboard';
import type { Crew } from '../../types/api';
import { Avatar } from '../account/Avatar';
import { ShareButton } from '../quests/ShareButton';
import { InviteSomeone } from './InviteSomeone';
import { Button } from '../ui/Button';
import { FormError } from '../ui/FormError';
import { Sheet } from '../ui/Sheet';
import { TextField } from '../ui/TextField';

const texts = {
  title: localized({ en: 'Crews', nl: 'Crews' }),
  lead: localized({
    en: 'A crew is a group that sends each other quests: family, friends, work. Share its link to bring people in.',
    nl: 'Een crew is een groep die elkaar quests stuurt: familie, vrienden, werk. Deel de link om mensen erbij te halen.',
  }),
  none: localized({
    en: 'You are in no crew yet. Make one, or make a quest and share it.',
    nl: 'Je zit nog in geen crew. Maak er een, of maak een quest en deel die.',
  }),
  members: localized({ en: '{count} people', nl: '{count} mensen' }),
  member: localized({ en: '1 person', nl: '1 persoon' }),
  captain: localized({ en: 'Captain', nl: 'Kapitein' }),
  board: localized({ en: 'Leaderboard', nl: 'Ranglijst' }),
  points: localized({ en: '{points} pts', nl: '{points} ptn' }),
  place: localized({ en: 'Place {place}', nl: 'Plek {place}' }),
  you: localized({ en: '(you)', nl: '(jij)' }),
  rename: localized({ en: 'Rename', nl: 'Naam wijzigen' }),
  name: localized({ en: 'Name of the crew', nl: 'Naam van de crew' }),
  save: localized({ en: 'Save', nl: 'Opslaan' }),
  cancel: localized({ en: 'Cancel', nl: 'Annuleren' }),
  remove: localized({ en: 'Remove', nl: 'Weghalen' }),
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
  newTitle: localized({ en: 'New crew', nl: 'Nieuwe crew' }),
  newPlaceholder: localized({ en: 'Family', nl: 'Familie' }),
  make: localized({ en: 'Make the crew', nl: 'Maak de crew' }),
};

type Props = {
  meId: string;
  meName: string;
  /** The crew the map shows opens first. */
  openCrewId: string | null;
  onClose: () => void;
};

/** Every crew someone is in, what they can do with it, and a new one at the bottom. */
export function CrewsSheet({ meId, meName, openCrewId, onClose }: Props) {
  const t = useText();
  const queryClient = useQueryClient();
  const crews = useCrews();
  const [name, setName] = useState('');

  const create = useMutation({
    mutationFn: createCrew,
    onSuccess: async () => {
      setName('');
      await queryClient.invalidateQueries({ queryKey: crewsKey });
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    create.mutate(name);
  }

  return (
    <Sheet title={t(texts.title)} onClose={onClose}>
      <p className="text-[15px] text-on-night-muted">{t(texts.lead)}</p>
      <InviteSomeone meName={meName} />
      {crews.data?.length === 0 && <p className="mt-3">{t(texts.none)}</p>}
      <div className="mt-4 flex flex-col">
        {crews.data?.map((crew, index) => (
          <CrewDetails key={crew.id} crew={crew} meId={meId} open={crew.id === openCrewId || (openCrewId === null && index === 0)} />
        ))}
      </div>
      <FormError error={crews.error} />
      <form onSubmit={submit} className="mt-6 flex flex-col gap-3 border-t border-night-line pt-4">
        <h3 className="title text-xl">{t(texts.newTitle)}</h3>
        <TextField label={t(texts.name)} placeholder={t(texts.newPlaceholder)} value={name} onChange={(event) => setName(event.target.value)} maxLength={30} required />
        <FormError error={create.error} />
        <Button type="submit" disabled={create.isPending}>
          {t(texts.make)}
        </Button>
      </form>
    </Sheet>
  );
}

function CrewDetails({ crew, meId, open }: { crew: Crew; meId: string; open: boolean }) {
  const t = useText();
  const queryClient = useQueryClient();
  const [renaming, setRenaming] = useState(false);
  const [newName, setNewName] = useState(crew.name);
  const [confirming, setConfirming] = useState<string | null>(null);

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
    onSuccess: async () => {
      setConfirming(null);
      await refresh();
    },
  });

  return (
    <details open={open} className="group border-b border-night-line">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-2 [&::-webkit-details-marker]:hidden">
        <span className="title min-w-0 text-2xl break-words">{crew.name}</span>
        <span className="flex shrink-0 items-center gap-1 text-[15px] text-on-night-muted">
          {crew.members.length === 1 ? t(texts.member) : t(texts.members).replace('{count}', String(crew.members.length))}
          <ChevronDown size={18} aria-hidden="true" className="group-open:rotate-180" />
        </span>
      </summary>
      <div className="pb-4">
        {renaming ? (
          <form
            className="flex flex-col gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              rename.mutate(newName);
            }}
          >
            <TextField label={t(texts.name)} value={newName} onChange={(event) => setNewName(event.target.value)} maxLength={30} required />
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
        ) : (
          <div className="-ml-2 flex flex-wrap gap-x-2">
            <ShareButton kind="crew" title={crew.name} code={crew.joinCode} />
            {crew.isCaptain && (
              <Button variant="quiet" onClick={() => setRenaming(true)}>
                {t(texts.rename)}
              </Button>
            )}
          </div>
        )}
        <h4 className="mt-3 text-[15px] text-on-night-muted">{t(texts.board)}</h4>
        <ol className="mt-1 flex flex-col">
          {standings(crew.members).map((member) => (
            <li key={member.id} className="flex flex-wrap items-center gap-3 py-1.5">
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
                {crew.isCaptain && member.id !== meId && confirming !== member.id && (
                  <Button variant="quiet" className="-ml-2 block min-h-11 text-[15px]" onClick={() => setConfirming(member.id)}>
                    {t(texts.remove)}
                  </Button>
                )}
              </span>
              <span className="font-semibold tabular-nums">{t(texts.points).replace('{points}', String(member.points))}</span>
              {confirming === member.id && member.id !== meId && (
                <div className="basis-full">
                  <p className="text-[15px] text-on-night-muted">{t(texts.goesWith).replace('{name}', member.name)}</p>
                  <Button variant="quiet" className="-ml-2" onClick={() => remove.mutate(member.id)} disabled={remove.isPending}>
                    {t(texts.sureRemove).replace('{name}', member.name)}
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ol>
        <FormError error={remove.error} />
        {confirming === meId ? (
          <div role="alert" className="mt-2">
            <p className="text-[15px]">{t(texts.goesWithYou)}</p>
            <Button variant="quiet" className="-ml-2" onClick={() => remove.mutate(meId)} disabled={remove.isPending}>
              {t(texts.sureLeave).replace('{crew}', crew.name)}
            </Button>
          </div>
        ) : (
          <Button variant="quiet" className="mt-2 -ml-2" onClick={() => setConfirming(meId)}>
            {t(texts.leave)}
          </Button>
        )}
      </div>
    </details>
  );
}
