import { useState, type FormEvent } from 'react';
import { ChevronDown, Clock, House, LocateFixed, LocateOff } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createQuest, updateQuest } from '../../api/quests';
import { crewsKey } from '../../hooks/useCrews';
import { questsKey } from '../../hooks/useQuests';
import { localized, useLocale, useText } from '../../i18n/locale';
import { defaultEnd, defaultStart, fromInputValue, timeLine, timeProblem, toInputValue } from '../../lib/questTime';
import { distanceInMetres, spotRadius, type Place } from '../../lib/atSpot';
import { sameHomeMetres } from '../../lib/homes';
import { questKindIcons, questKindNames, questKinds, questPoints } from '../../lib/questKinds';
import { QuestKind, type Crew, type Person, type Quest, type QuestRequest } from '../../types/api';
import { Avatar } from '../account/Avatar';
import { Button } from '../ui/Button';
import { FormError } from '../ui/FormError';
import { Sheet } from '../ui/Sheet';
import { TextField } from '../ui/TextField';

const texts = {
  newTitle: localized({ en: 'New quest', nl: 'Nieuwe quest' }),
  editTitle: localized({ en: 'Change quest', nl: 'Quest aanpassen' }),
  title: localized({ en: 'What is the quest?', nl: 'Wat is de quest?' }),
  titlePlaceholder: localized({ en: 'Bring her flowers', nl: 'Neem bloemen mee' }),
  kind: localized({ en: 'Kind', nl: 'Soort' }),
  description: localized({ en: 'Details (optional)', nl: 'Toelichting (mag leeg)' }),
  descriptionPlaceholder: localized({ en: 'Tulips, any colour', nl: 'Tulpen, maakt niet uit welke kleur' }),
  address: localized({ en: 'Address (optional)', nl: 'Adres (mag leeg)' }),
  addressHint: localized({ en: 'The pin on the map is the place; this line helps to find it.', nl: 'De pin op de kaart is de plek; deze regel helpt om hem te vinden.' }),
  points: localized({ en: 'Reward', nl: 'Beloning' }),
  pointsUnit: localized({ en: 'points', nl: 'punten' }),
  seenBy: localized({ en: 'Who sees it?', nl: 'Wie ziet hem?' }),
  noCrew: localized({
    en: 'Only you for now. Once it is on the map, share its link: whoever opens it joins your new crew.',
    nl: 'Voor nu alleen jij. Staat hij op de kaart, deel dan de link: wie hem opent, komt in je nieuwe crew.',
  }),
  crew: localized({ en: 'Crew', nl: 'Crew' }),
  inCrew: localized({ en: 'In {crew}', nl: 'In {crew}' }),
  wholeCrew: localized({ en: 'Everyone in {crew}', nl: 'Iedereen in {crew}' }),
  wholeCrewHint: localized({ en: 'Also who joins later.', nl: 'Ook wie er later bij komt.' }),
  picked: localized({ en: 'Only who I pick', nl: 'Alleen wie ik kies' }),
  alone: localized({
    en: 'Nobody else is in this crew yet. Share the quest, or the crew under Crews.',
    nl: 'Er zit nog niemand anders in deze crew. Deel de quest, of de crew onder Crews.',
  }),
  completedBy: localized({ en: 'Who completes it?', nl: 'Wie voltooit hem?' }),
  firstOne: localized({ en: 'One person, for everyone', nl: 'Eén persoon, voor iedereen' }),
  firstOneHint: localized({ en: 'Like getting the groceries.', nl: 'Zoals boodschappen halen.' }),
  everyone: localized({ en: 'Everyone, each on their own', nl: 'Iedereen, ieder voor zich' }),
  public: localized({ en: 'Anyone with the QR code', nl: 'Iedereen met de QR-code' }),
  publicHint: localized({
    en: 'For a poster. Whoever scans it can do it, each on their own, and so can your crew. Strangers never see your crew.',
    nl: 'Voor een poster. Wie hem scant kan hem doen, ieder voor zich, en je crew ook. Onbekenden zien je crew nooit.',
  }),
  everyoneHint: localized({ en: 'Like a ride on the roller coaster. Each earns the points.', nl: 'Zoals een rondje in de achtbaan. Iedereen krijgt de punten.' }),
  create: localized({ en: 'Drop the quest', nl: 'Zet de quest neer' }),
  save: localized({ en: 'Save', nl: 'Opslaan' }),
  atSpot: localized({ en: 'Only tick off at the spot', nl: 'Alleen afvinken op de plek' }),
  atHome: localized({ en: "At {name}'s home", nl: 'Bij {name} thuis' }),
  atHomeHint: localized({
    en: 'Only people who see this home exactly can get it. The pin moves along when the home moves.',
    nl: 'Alleen wie dit huis precies ziet, kan hem krijgen. De pin verhuist mee als het huis verhuist.',
  }),
  ownHome: localized({ en: 'Whoever sees this quest also sees where you live.', nl: 'Wie deze quest ziet, ziet ook waar je woont.' }),
  time: localized({ en: 'Time', nl: 'Tijd' }),
  always: localized({ en: 'Always, from now on', nl: 'Altijd, vanaf nu' }),
  startsOn: localized({ en: 'Starts on', nl: 'Begint op' }),
  endsOn: localized({ en: 'Ends on', nl: 'Verloopt op' }),
  timeHint: localized({
    en: 'For a party or a film night. Before the start it is on the map already, but it can only be ticked off from then. After the end it leaves the map.',
    nl: 'Voor een feest of filmavond. Voor de start staat hij al op de kaart, maar afvinken kan pas vanaf dan. Na het einde verdwijnt hij.',
  }),
  endBeforeStart: localized({ en: 'The end has to come after the start.', nl: 'Het einde moet na de start komen.' }),
  endPassed: localized({ en: 'The end has passed already. Pick a later moment.', nl: 'Het einde is al voorbij. Kies een later moment.' }),
  atSpotHint: localized({
    en: 'Whoever does it then has to be within {metres} m of the pin. Their own phone checks this: we never see where they are.',
    nl: 'Wie hem doet, moet dan binnen {metres} m van de pin zijn. Dat kijkt hun eigen telefoon na: wij zien niet waar ze zijn.',
  }),
};

type Props = {
  /** The quest to change; without it a new one is made at `place`. */
  quest?: Quest;
  /** The crews a quest can go to; someone new joins through the quest's or the crew's link. */
  crews: Crew[];
  /** The crew the map shows, where a new quest goes unless another is picked. */
  crewId: string | null;
  meId: string;
  /** A quest for a friend starts for that one person. */
  inviteeId?: string;
  /** A new quest at this friend's home, which the maker sees exactly. */
  homeOf?: Person;
  /** Your own home, so a quest dropped on it warns that it shows where you live. */
  ownHome?: Place | null;
  place: { latitude: number; longitude: number; address: string | null };
  onDone: (quest: Quest) => void;
  onClose: () => void;
};

export function QuestForm({ quest, crews, crewId: shownCrewId, meId, inviteeId, homeOf, ownHome, place, onDone, onClose }: Props) {
  const t = useText();
  const { locale } = useLocale();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState(quest?.title ?? '');
  const [kind, setKind] = useState<QuestKind>(quest?.kind ?? QuestKind.Flowers);
  const [description, setDescription] = useState(quest?.description ?? '');
  const [address, setAddress] = useState(quest?.address ?? place.address ?? '');
  const [points, setPoints] = useState(quest?.points ?? 25);
  const [crewId, setCrewId] = useState<string | undefined>(quest?.crewId ?? shownCrewId ?? crews[0]?.id);
  // A home shows where someone lives, so a quest there never goes to a whole crew or a poster.
  const atHomeOf = quest?.atHomeOf ?? homeOf ?? null;
  const atOwnHome = !atHomeOf && !!ownHome && distanceInMetres(ownHome, quest ?? place) <= sameHomeMetres;
  const [forWholeCrew, setForWholeCrew] = useState(quest?.forWholeCrew ?? (crews.length > 0 && !inviteeId && !atHomeOf));
  const [everyoneCompletes, setEveryoneCompletes] = useState(false);
  const [onlyAtSpot, setOnlyAtSpot] = useState(quest?.onlyAtSpot ?? false);
  const [isPublic, setIsPublic] = useState(quest?.isPublic ?? false);
  const [startsOn, setStartsOn] = useState<string | null>(quest?.startsOn ?? null);
  const [endsOn, setEndsOn] = useState<string | null>(quest?.endsOn ?? null);
  const times = { startsOn, endsOn };
  const problem = timeProblem(times, new Date());
  const [inviteeIds, setInviteeIds] = useState<string[]>(quest?.invitees.map((person) => person.id) ?? (inviteeId ? [inviteeId] : []));
  const crew = crews.find((option) => option.id === crewId);
  const others = crew?.members.filter((member) => member.id !== meId) ?? [];

  function chooseAudience(wholeCrew: boolean) {
    setForWholeCrew(wholeCrew);
    setIsPublic(false);
  }

  function toggle(id: string) {
    setInviteeIds((ids) => (ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]));
  }

  const save = useMutation({
    mutationFn: (request: QuestRequest) => (quest ? updateQuest(quest.id, request) : createQuest(request)),
    onSuccess: async (saved) => {
      // A first quest makes the maker's own crew, which the card then names.
      await Promise.all([queryClient.invalidateQueries({ queryKey: questsKey }), queryClient.invalidateQueries({ queryKey: crewsKey })]);
      onDone(saved);
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    if (problem) return;
    save.mutate({
      title,
      kind,
      description: description || null,
      latitude: quest?.latitude ?? place.latitude,
      longitude: quest?.longitude ?? place.longitude,
      address: atHomeOf ? null : address || null,
      points,
      // The crew is fixed once a quest is made.
      crewId: quest ? undefined : crewId,
      forWholeCrew: forWholeCrew || isPublic,
      inviteeIds: forWholeCrew || isPublic ? [] : inviteeIds,
      // Fixed once made, like the crew.
      everyoneCompletes: quest ? undefined : everyoneCompletes || isPublic,
      isPublic: quest ? undefined : isPublic,
      onlyAtSpot,
      atHomeOf: quest ? undefined : homeOf?.id,
      times,
    });
  }

  return (
    <Sheet title={t(quest ? texts.editTitle : texts.newTitle)} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <TextField
          label={t(texts.title)}
          placeholder={t(texts.titlePlaceholder)}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={60}
          required
        />
        <fieldset>
          <legend className="mb-2 text-[15px] text-on-night-muted">{t(texts.kind)}</legend>
          <div className="flex flex-wrap gap-2">
            {questKinds.map((option) => {
              const Icon = questKindIcons[option];
              return (
                <label
                  key={option}
                  className={`flex min-h-11 cursor-pointer items-center gap-1.5 border px-3 has-focus-visible:outline-3 has-focus-visible:outline-accent ${option === kind ? 'border-accent bg-accent text-on-accent' : 'border-night-line text-on-night'}`}
                >
                  <input type="radio" name="kind" value={option} checked={option === kind} onChange={() => setKind(option)} className="sr-only" />
                  <Icon size={16} aria-hidden="true" />
                  {t(questKindNames[option])}
                </label>
              );
            })}
          </div>
        </fieldset>
        <div>
          <label htmlFor="quest-description" className="mb-1 block text-[15px] text-on-night-muted">
            {t(texts.description)}
          </label>
          <textarea
            id="quest-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder={t(texts.descriptionPlaceholder)}
            maxLength={300}
            rows={3}
            className="w-full border border-night-line bg-night-raised p-3 text-base text-on-night placeholder:text-on-night-muted focus-visible:border-accent"
          />
        </div>
        {atHomeOf ? (
          <div>
            <p className="flex items-center gap-1.5">
              <House size={18} aria-hidden="true" className="shrink-0" />
              {t(texts.atHome).replace('{name}', atHomeOf.name)}
            </p>
            <p className="mt-1 text-[15px] text-on-night-muted">{t(texts.atHomeHint)}</p>
          </div>
        ) : (
          <TextField label={t(texts.address)} hint={t(texts.addressHint)} value={address} onChange={(event) => setAddress(event.target.value)} maxLength={150} />
        )}
        <div>
          <button
            type="button"
            role="switch"
            aria-checked={onlyAtSpot}
            aria-describedby="quest-at-spot-hint"
            onClick={() => setOnlyAtSpot(!onlyAtSpot)}
            className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 text-left text-on-night"
          >
            <span className="flex items-center gap-2">
              {onlyAtSpot ? <LocateFixed size={18} aria-hidden="true" /> : <LocateOff size={18} aria-hidden="true" className="text-on-night-muted" />}
              {t(texts.atSpot)}
            </span>
            <span aria-hidden="true" className={`flex h-6 w-11 shrink-0 items-center border-2 p-0.5 ${onlyAtSpot ? 'justify-end border-accent bg-accent' : 'justify-start border-night-line'}`}>
              <span className={`size-4 ${onlyAtSpot ? 'bg-on-accent' : 'bg-on-night-muted'}`} />
            </span>
          </button>
          <p id="quest-at-spot-hint" className="mt-1 text-[15px] text-on-night-muted">
            {t(texts.atSpotHint).replace('{metres}', String(spotRadius))}
          </p>
        </div>
        <details open={!!(startsOn || endsOn)} className="group">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 text-on-night [&::-webkit-details-marker]:hidden">
            <span className="flex items-center gap-2">
              <Clock size={18} aria-hidden="true" className={startsOn || endsOn ? '' : 'text-on-night-muted'} />
              {t(texts.time)}
            </span>
            <span className="flex min-w-0 items-center gap-1.5 text-[15px] text-on-night-muted">
              <span className="truncate">{timeLine(times, locale, new Date()) ?? t(texts.always)}</span>
              <ChevronDown size={18} aria-hidden="true" className="shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
            </span>
          </summary>
          <div className="mt-2 flex flex-col gap-3 border-l-2 border-night-line pl-3">
            <TimeSwitch
              id="quest-starts"
              label={t(texts.startsOn)}
              value={startsOn}
              onChange={(value) => setStartsOn(value === undefined ? defaultStart(new Date()) : value)}
            />
            <TimeSwitch
              id="quest-ends"
              label={t(texts.endsOn)}
              value={endsOn}
              onChange={(value) => setEndsOn(value === undefined ? defaultEnd(startsOn, new Date()) : value)}
            />
            <p className="text-[15px] text-on-night-muted">{t(texts.timeHint)}</p>
            {problem && (
              <p role="alert" className="text-[15px] font-semibold text-accent">
                {t(texts[problem])}
              </p>
            )}
          </div>
        </details>
        <fieldset>
          <legend className="mb-2 text-[15px] text-on-night-muted">{t(texts.points)}</legend>
          <div className="grid grid-cols-4">
            {questPoints.map((option) => (
              <label
                key={option}
                className={`title grid min-h-12 cursor-pointer place-items-center border text-xl has-focus-visible:outline-3 has-focus-visible:outline-accent ${option === points ? 'border-accent bg-accent text-on-accent' : 'border-night-line text-on-night'}`}
              >
                <input type="radio" name="points" value={option} checked={option === points} onChange={() => setPoints(option)} className="sr-only" />
                <span>
                  +{option}
                  <span className="sr-only"> {t(texts.pointsUnit)}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 text-[15px] text-on-night-muted">{t(texts.seenBy)}</legend>
          {atOwnHome && (
            <p className="mb-3 flex items-start gap-2 text-[15px]">
              <House size={16} aria-hidden="true" className="mt-1 shrink-0" />
              {t(texts.ownHome)}
            </p>
          )}
          {quest?.isPublic ? (
            <p className="text-[15px]">{t(texts.public)}</p>
          ) : !crew ? (
            <label className="flex min-h-11 cursor-pointer items-center gap-3">
              <input type="radio" name="audience" checked={!isPublic} onChange={() => setIsPublic(false)} className="size-5 shrink-0 accent-accent" />
              <span className="text-[15px]">{t(texts.noCrew)}</span>
            </label>
          ) : (
            <div className="flex flex-col gap-3">
              {quest || atHomeOf || crews.length === 1 ? (
                <p className="text-[15px]">{t(texts.inCrew).replace('{crew}', crew.name)}</p>
              ) : (
                <div>
                  <label htmlFor="quest-crew" className="mb-1 block text-[15px] text-on-night-muted">
                    {t(texts.crew)}
                  </label>
                  <select
                    id="quest-crew"
                    value={crew.id}
                    onChange={(event) => {
                      setCrewId(event.target.value);
                      setInviteeIds([]);
                    }}
                    className="min-h-12 w-full border border-night-line bg-night-raised px-3 text-base text-on-night focus-visible:border-accent"
                  >
                    {crews.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              {!atHomeOf && (
                <>
                  <label className="flex min-h-11 cursor-pointer items-center gap-3">
                    <input type="radio" name="audience" checked={forWholeCrew && !isPublic} onChange={() => chooseAudience(true)} className="size-5 shrink-0 accent-accent" />
                    <span>
                      {t(texts.wholeCrew).replace('{crew}', crew.name)}
                      <span className="block text-[15px] text-on-night-muted">{t(texts.wholeCrewHint)}</span>
                    </span>
                  </label>
                  <label className="flex min-h-11 cursor-pointer items-center gap-3">
                    <input type="radio" name="audience" checked={!forWholeCrew && !isPublic} onChange={() => chooseAudience(false)} className="size-5 shrink-0 accent-accent" />
                    {t(texts.picked)}
                  </label>
                </>
              )}
              {!forWholeCrew &&
                !isPublic &&
                (others.length === 0 ? (
                  <p className="text-[15px] text-on-night-muted">{t(texts.alone)}</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {others.map((person) => {
                      const picked = inviteeIds.includes(person.id);
                      return (
                        <label
                          key={person.id}
                          className={`flex min-h-11 cursor-pointer items-center gap-2 border py-1 pr-3 pl-1 has-focus-visible:outline-3 has-focus-visible:outline-accent ${picked ? 'border-accent bg-night-raised' : 'border-night-line'}`}
                        >
                          <input type="checkbox" checked={picked} onChange={() => toggle(person.id)} className="sr-only" />
                          <Avatar name={person.name} colour={person.colour} emoji={person.emoji} className="size-8 text-lg" />
                          {person.name}
                        </label>
                      );
                    })}
                  </div>
                ))}
            </div>
          )}
          {!quest && !atHomeOf && (
            <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-3">
              <input type="radio" name="audience" checked={isPublic} onChange={() => setIsPublic(true)} className="size-5 shrink-0 accent-accent" />
              <span>
                {t(texts.public)}
                <span className="block text-[15px] text-on-night-muted">{t(texts.publicHint)}</span>
              </span>
            </label>
          )}
        </fieldset>
        {!quest && !isPublic && (
          <fieldset>
            <legend className="mb-2 text-[15px] text-on-night-muted">{t(texts.completedBy)}</legend>
            <label className="flex min-h-11 cursor-pointer items-center gap-3">
              <input type="radio" name="completion" checked={!everyoneCompletes} onChange={() => setEveryoneCompletes(false)} className="size-5 shrink-0 accent-accent" />
              <span>
                {t(texts.firstOne)}
                <span className="block text-[15px] text-on-night-muted">{t(texts.firstOneHint)}</span>
              </span>
            </label>
            <label className="flex min-h-11 cursor-pointer items-center gap-3">
              <input type="radio" name="completion" checked={everyoneCompletes} onChange={() => setEveryoneCompletes(true)} className="size-5 shrink-0 accent-accent" />
              <span>
                {t(texts.everyone)}
                <span className="block text-[15px] text-on-night-muted">{t(texts.everyoneHint)}</span>
              </span>
            </label>
          </fieldset>
        )}
        <FormError error={save.error} />
        <Button type="submit" disabled={save.isPending}>
          {t(quest ? texts.save : texts.create)}
        </Button>
      </form>
    </Sheet>
  );
}

type TimeSwitchProps = {
  id: string;
  label: string;
  /** The moment in UTC, or null while the switch is off. */
  value: string | null;
  /** undefined asks for a sensible first moment, null switches it off. */
  onChange: (value: string | null | undefined) => void;
};

/** A switch that shows the date and time field once it is on; the field holds the device's own time. */
function TimeSwitch({ id, label, value, onChange }: TimeSwitchProps) {
  const on = value !== null;
  return (
    <div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        onClick={() => onChange(on ? null : undefined)}
        className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 text-left text-on-night"
      >
        {label}
        <span aria-hidden="true" className={`flex h-6 w-11 shrink-0 items-center border-2 p-0.5 ${on ? 'justify-end border-accent bg-accent' : 'justify-start border-night-line'}`}>
          <span className={`size-4 ${on ? 'bg-on-accent' : 'bg-on-night-muted'}`} />
        </span>
      </button>
      {on && (
        <input
          id={id}
          type="datetime-local"
          aria-label={label}
          value={toInputValue(value)}
          onChange={(event) => event.target.value && onChange(fromInputValue(event.target.value))}
          required
          className="mt-1 min-h-12 w-full border border-night-line bg-night-raised px-3 text-base text-on-night [color-scheme:dark] focus-visible:border-accent"
        />
      )}
    </div>
  );
}
