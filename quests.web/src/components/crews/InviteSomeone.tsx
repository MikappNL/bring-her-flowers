import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { UserPlus } from 'lucide-react';
import { createCrew } from '../../api/crews';
import { crewsKey } from '../../hooks/useCrews';
import { localized, useText } from '../../i18n/locale';
import { duoCrewName } from '../../lib/duoCrew';
import { crewLink, linkOrigin } from '../../lib/invite';
import { isApp } from '../../native/platform';
import { canShare, share } from '../../native/share';
import { Button } from '../ui/Button';
import { FormError } from '../ui/FormError';
import { TextField } from '../ui/TextField';

const texts = {
  open: localized({ en: 'Invite someone', nl: 'Nodig iemand uit' }),
  who: localized({ en: 'Who do you invite?', nl: 'Wie nodig je uit?' }),
  whoPlaceholder: localized({ en: 'Sam', nl: 'Sam' }),
  hint: localized({
    en: 'For quests with one person: you get a crew of your own, with its own map and leaderboard.',
    nl: 'Voor quests met één persoon: jullie krijgen een eigen crew, met een eigen kaart en ranglijst.',
  }),
  make: localized({ en: 'Make and share the link', nl: 'Maak en deel de link' }),
  invite: localized({ en: 'Join {crew} on Questpin', nl: 'Doe mee met {crew} op Questpin' }),
  sent: localized({
    en: 'Once {name} opens it, you are both in “{crew}”.',
    nl: 'Zodra {name} hem opent, zitten jullie samen in “{crew}”.',
  }),
  copied: localized({
    en: 'Link copied. Send it to {name}. Once {name} opens it, you are both in “{crew}”.',
    nl: 'Link gekopieerd. Stuur hem naar {name}. Zodra {name} hem opent, zitten jullie samen in “{crew}”.',
  }),
};

/** A shortcut to a crew for two: one name, then the crew's link goes out at once. */
export function InviteSomeone({ meName }: { meName: string }) {
  const t = useText();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [done, setDone] = useState<string | null>(null);

  const invite = useMutation({
    mutationFn: () => createCrew(duoCrewName(meName, name)),
    onSuccess: async (crew) => {
      await queryClient.invalidateQueries({ queryKey: crewsKey });
      const url = crewLink(crew.joinCode, linkOrigin(isApp(), location.origin));
      const fill = (text: string) => text.replaceAll('{name}', name.trim()).replace('{crew}', crew.name);
      if (canShare()) {
        await share({ title: crew.name, text: t(texts.invite).replace('{crew}', crew.name), url });
        setDone(fill(t(texts.sent)));
      } else {
        await navigator.clipboard.writeText(url);
        setDone(fill(t(texts.copied)));
      }
      setOpen(false);
      setName('');
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    invite.mutate();
  }

  if (!open) {
    return (
      <div className="mt-4">
        <Button variant="quiet" className="-ml-2 inline-flex items-center gap-2" onClick={() => setOpen(true)}>
          <UserPlus size={18} aria-hidden="true" />
          {t(texts.open)}
        </Button>
        <p aria-live="polite" className="text-[15px] text-on-night-muted empty:hidden">
          {done ?? ''}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mt-4 flex flex-col gap-3 border-y border-night-line py-4">
      <TextField label={t(texts.who)} placeholder={t(texts.whoPlaceholder)} value={name} onChange={(event) => setName(event.target.value)} maxLength={30} required />
      <p className="-mt-1 text-[15px] text-on-night-muted">{t(texts.hint)}</p>
      <FormError error={invite.error} />
      <Button type="submit" disabled={invite.isPending}>
        {t(texts.make)}
      </Button>
    </form>
  );
}
