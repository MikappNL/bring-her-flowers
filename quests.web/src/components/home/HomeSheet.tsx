import { useState, type ReactNode } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Home as HomeGlyph } from 'lucide-react';
import { hideHome, homeChecked, shareHome } from '../../api/home';
import { useCrews } from '../../hooks/useCrews';
import { useFriends } from '../../hooks/useFriends';
import { useHome } from '../../hooks/useHome';
import { ownHomeKey, useOwnHome } from '../../hooks/useHomes';
import { localized, useText } from '../../i18n/locale';
import { removeHome, type Home } from '../../lib/home';
import { peopleWhoSee } from '../../lib/homes';
import type { HomeShare, OwnHome } from '../../types/api';
import { Avatar } from '../account/Avatar';
import { CrewMark } from '../crews/CrewMark';
import { Button } from '../ui/Button';
import { FormError } from '../ui/FormError';
import { Sheet } from '../ui/Sheet';

const texts = {
  title: localized({ en: 'Your home', nl: 'Mijn huis' }),
  none: localized({ en: 'Your home is not on the map yet', nl: 'Je huis staat nog niet op de kaart' }),
  onlyYou: localized({ en: 'Only you see your home', nl: 'Alleen jij ziet je huis' }),
  onePerson: localized({ en: '1 person sees your home', nl: '1 persoon ziet je huis' }),
  people: localized({ en: '{count} people see your home', nl: '{count} mensen zien je huis' }),
  stays: localized({
    en: 'It stays on this device: we never receive it. On another device you put it down again.',
    nl: 'Het blijft op dit apparaat: wij krijgen het niet. Op een ander apparaat zet je het opnieuw neer.',
  }),
  shared: localized({
    en: 'Who you pick gets it from our server. Turning someone off works at once.',
    nl: 'Wie je kiest, krijgt het via onze server. Iemand uitzetten werkt meteen.',
  }),
  place: localized({ en: 'Put your home on the map', nl: 'Zet je huis op de kaart' }),
  spot: localized({ en: 'A spot on the map', nl: 'Een plek op de kaart' }),
  who: localized({ en: 'Who sees it', nl: 'Wie ziet het' }),
  friends: localized({ en: 'Friends', nl: 'Vrienden' }),
  noFriends: localized({ en: 'No friends yet. You add them under People.', nl: 'Nog geen vrienden. Die voeg je toe onder Mensen.' }),
  crews: localized({ en: 'Crews', nl: 'Crews' }),
  crewPeople: localized({ en: '{count} people, also who joins later', nl: '{count} mensen, ook wie later bijkomt' }),
  crewPerson: localized({ en: '1 person, also who joins later', nl: '1 persoon, ook wie later bijkomt' }),
  crewRough: localized({ en: 'A crew only sees roughly where you live.', nl: 'Een crew ziet alleen ongeveer waar je woont.' }),
  rough: localized({ en: 'Roughly', nl: 'In de buurt' }),
  exact: localized({ en: 'Exactly', nl: 'Precies' }),
  roughHint: localized({ en: 'A circle of about 400 m with your home somewhere in it', nl: 'Een cirkel van ongeveer 400 m met je huis ergens erin' }),
  exactHint: localized({ en: 'Your home on its spot', nl: 'Je huis op de juiste plek' }),
  together: localized({
    en: 'Living together? Whoever sees your home also knows where your housemates live.',
    nl: 'Woon je samen? Wie jouw huis ziet, weet ook waar je huisgenoten wonen.',
  }),
  askAgainOne: localized({ en: 'Your home is still shown to 1 person. Is that still right?', nl: 'Je huis is nog zichtbaar voor 1 persoon. Klopt dat nog?' }),
  askAgain: localized({ en: 'Your home is still shown to {count} people. Is that still right?', nl: 'Je huis is nog zichtbaar voor {count} mensen. Klopt dat nog?' }),
  stillRight: localized({ en: 'Yes, that is right', nl: 'Ja, dat klopt' }),
  hide: localized({ en: 'Hide from everyone', nl: 'Verberg voor iedereen' }),
  move: localized({ en: 'Move', nl: 'Verplaatsen' }),
  remove: localized({ en: 'Take away', nl: 'Haal weg' }),
  sureRemove: localized({ en: 'Yes, take your home away', nl: 'Ja, haal je huis weg' }),
  removeNote: localized({ en: 'Your home goes from the map, and from everyone who sees it.', nl: 'Je huis verdwijnt van de kaart, en bij iedereen die het ziet.' }),
};

type Props = {
  meId: string;
  /** The place is picked on the map, so the sheet makes way for it. */
  onPlace: () => void;
  onClose: () => void;
};

/** Your own home: where it is, who sees it (nobody, until you pick someone), and the way to change or remove it. */
export function HomeSheet({ meId, onPlace, onClose }: Props) {
  const t = useText();
  const queryClient = useQueryClient();
  const home = useHome(meId);
  const own = useOwnHome();
  const crews = useCrews();
  const friends = useFriends();
  const [confirming, setConfirming] = useState(false);
  const shares = own.data?.shares ?? [];
  const seenBy = peopleWhoSee(shares, crews.data ?? [], meId);

  const share = useMutation({
    mutationFn: ({ at, next }: { at: Home; next: HomeShare[] }) => shareHome(at.latitude, at.longitude, next),
    onSuccess: (result) => queryClient.setQueryData(ownHomeKey, result),
  });
  const hide = useMutation({
    mutationFn: hideHome,
    onSuccess: () => queryClient.setQueryData<OwnHome>(ownHomeKey, { latitude: null, longitude: null, shares: [], askAgain: false }),
  });
  const checked = useMutation({
    mutationFn: homeChecked,
    onSuccess: () => queryClient.setQueryData<OwnHome>(ownHomeKey, (old) => old && { ...old, askAgain: false }),
  });
  const remove = useMutation({
    // The server forgets it first, so nobody keeps seeing a home that is gone from the phone.
    mutationFn: async () => {
      if (shares.length > 0) await hide.mutateAsync();
      removeHome(meId);
    },
    onSuccess: () => setConfirming(false),
  });

  if (!home) {
    return (
      <Sheet title={t(texts.title)} onClose={onClose}>
        <h3 className="title text-2xl">{t(texts.none)}</h3>
        <p className="mt-1 text-[15px] text-on-night-muted">{t(texts.stays)}</p>
        <Button className="mt-4 flex w-full items-center justify-center gap-2" onClick={onPlace}>
          <HomeGlyph size={20} aria-hidden="true" />
          {t(texts.place)}
        </Button>
      </Sheet>
    );
  }

  const shareOf = (friendId: string | null, crewId: string | null) => shares.find((s) => s.friendId === friendId && s.crewId === crewId);
  function setShare(friendId: string | null, crewId: string | null, level: 'off' | 'rough' | 'exact') {
    const rest = shares.filter((s) => !(s.friendId === friendId && s.crewId === crewId));
    share.mutate({ at: home!, next: level === 'off' ? rest : [...rest, { friendId, crewId, exact: level === 'exact' }] });
  }

  const busy = share.isPending || hide.isPending;
  const headline = seenBy === 0 ? t(texts.onlyYou) : seenBy === 1 ? t(texts.onePerson) : t(texts.people).replace('{count}', String(seenBy));

  return (
    <Sheet title={t(texts.title)} onClose={onClose}>
      {own.data?.askAgain && seenBy > 0 && (
        <div role="alert" className="card-line mb-4 bg-night-raised p-4">
          <p>{seenBy === 1 ? t(texts.askAgainOne) : t(texts.askAgain).replace('{count}', String(seenBy))}</p>
          <Button variant="quiet" className="mt-1 -ml-2" onClick={() => checked.mutate()} disabled={checked.isPending}>
            {t(texts.stillRight)}
          </Button>
        </div>
      )}

      <h3 className="title text-2xl">{headline}</h3>
      <p className="mt-1">{home.address ?? t(texts.spot)}</p>
      <p className="mt-1 text-[15px] text-on-night-muted">{t(shares.length > 0 ? texts.shared : texts.stays)}</p>

      <section className="mt-6" aria-labelledby="home-who">
        <h4 id="home-who" className="title text-xl">
          {t(texts.who)}
        </h4>

        <p className="mt-3 text-[15px] text-on-night-muted">{t(texts.friends)}</p>
        {friends.data?.friends.length === 0 && <p className="text-[15px]">{t(texts.noFriends)}</p>}
        <ul className="flex flex-col">
          {friends.data?.friends.map((friend) => {
            const current = shareOf(friend.id, null);
            return (
              <li key={friend.id} className="border-b border-night-line py-2">
                <ShareSwitch
                  label={friend.name}
                  icon={<Avatar name={friend.name} colour={friend.colour} emoji={friend.emoji} className="size-9 text-xl" />}
                  on={current !== undefined}
                  disabled={busy}
                  onToggle={() => setShare(friend.id, null, current ? 'off' : 'rough')}
                />
                {current && (
                  <fieldset className="mt-1 flex flex-col pl-12">
                    <legend className="sr-only">{friend.name}</legend>
                    {(['rough', 'exact'] as const).map((level) => {
                      const id = `home-${friend.id}-${level}`;
                      return (
                        <div key={level} className="flex min-h-11 items-center gap-3">
                          <input
                            id={id}
                            type="radio"
                            name={`home-${friend.id}`}
                            checked={current.exact === (level === 'exact')}
                            onChange={() => setShare(friend.id, null, level)}
                            disabled={busy}
                            aria-describedby={`${id}-hint`}
                            className="size-5 shrink-0 cursor-pointer accent-accent"
                          />
                          <span>
                            <label htmlFor={id} className="cursor-pointer">
                              {t(texts[level])}
                            </label>
                            <span id={`${id}-hint`} className="block text-[15px] text-on-night-muted">
                              {t(level === 'exact' ? texts.exactHint : texts.roughHint)}
                            </span>
                          </span>
                        </div>
                      );
                    })}
                  </fieldset>
                )}
              </li>
            );
          })}
        </ul>

        {crews.data && crews.data.length > 0 && (
          <>
            <p className="mt-4 text-[15px] text-on-night-muted">{t(texts.crews)}</p>
            <ul className="flex flex-col">
              {crews.data.map((crew) => {
                const others = crew.members.filter((member) => member.id !== meId).length;
                return (
                  <li key={crew.id} className="border-b border-night-line py-2">
                    <ShareSwitch
                      label={crew.name}
                      icon={<CrewMark look={crew} className="size-9" iconSize={20} />}
                      line={others === 1 ? t(texts.crewPerson) : t(texts.crewPeople).replace('{count}', String(others))}
                      on={shareOf(null, crew.id) !== undefined}
                      disabled={busy}
                      onToggle={() => setShare(null, crew.id, shareOf(null, crew.id) ? 'off' : 'rough')}
                    />
                  </li>
                );
              })}
            </ul>
            <p className="mt-1 text-[15px] text-on-night-muted">{t(texts.crewRough)}</p>
          </>
        )}
        <p className="mt-3 text-[15px] text-on-night-muted">{t(texts.together)}</p>
        <FormError error={share.error ?? hide.error ?? checked.error} />
      </section>

      <div className="mt-6 flex flex-col">
        {shares.length > 0 && (
          <Button variant="quiet" className="-ml-2 self-start" onClick={() => hide.mutate()} disabled={busy}>
            {t(texts.hide)}
          </Button>
        )}
        <Button variant="quiet" className="-ml-2 self-start" onClick={onPlace}>
          {t(texts.move)}
        </Button>
        {confirming ? (
          <div role="alert" className="mt-2">
            <p className="text-[15px]">{t(texts.removeNote)}</p>
            <Button variant="quiet" className="-ml-2" onClick={() => remove.mutate()} disabled={remove.isPending}>
              {t(texts.sureRemove)}
            </Button>
            <FormError error={remove.error} />
          </div>
        ) : (
          <Button variant="quiet" className="-ml-2 self-start" onClick={() => setConfirming(true)}>
            {t(texts.remove)}
          </Button>
        )}
      </div>
    </Sheet>
  );
}

type SwitchProps = { label: string; icon: ReactNode; line?: string; on: boolean; disabled: boolean; onToggle: () => void };

function ShareSwitch({ label, icon, line, on, disabled, onToggle }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onToggle}
      disabled={disabled}
      className="flex min-h-11 w-full cursor-pointer items-center gap-3 text-left text-on-night disabled:cursor-wait"
    >
      {icon}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="break-words">{label}</span>
        {line && <span className="text-[15px] text-on-night-muted">{line}</span>}
      </span>
      <span aria-hidden="true" className={`flex h-6 w-11 shrink-0 items-center border-2 p-0.5 ${on ? 'justify-end border-accent bg-accent' : 'justify-start border-night-line'}`}>
        <span className={`size-4 ${on ? 'bg-on-accent' : 'bg-on-night-muted'}`} />
      </span>
    </button>
  );
}
