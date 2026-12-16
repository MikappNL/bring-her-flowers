import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { startAsGuest } from '../../api/me';
import { meKey } from '../../hooks/useMe';
import { localized, useLocale, useText } from '../../i18n/locale';
import { saveSessionKey } from '../../lib/session';
import { AvatarColour, Language, type InvitePreview } from '../../types/api';
import { Avatar } from './Avatar';
import { Button } from '../ui/Button';
import { FormError } from '../ui/FormError';
import { TextField } from '../ui/TextField';
import { ColourPicker } from './ColourPicker';

const texts = {
  title: localized({ en: 'Who is playing?', nl: 'Wie speelt er?' }),
  lead: localized({
    en: 'Pick a name and a colour. Others see them on the quests you send.',
    nl: 'Kies een naam en een kleur. Anderen zien die op de quests die je stuurt.',
  }),
  name: localized({ en: 'Your name', nl: 'Je naam' }),
  invited: localized({ en: '{name} sent you a quest', nl: '{name} stuurt je een quest' }),
  points: localized({ en: '+{points} points', nl: '+{points} punten' }),
  joinLead: localized({
    en: 'Pick a name and a colour to join. {name} sees them on the quest.',
    nl: 'Kies een naam en een kleur om mee te doen. {name} ziet die bij de quest.',
  }),
  start: localized({ en: 'Start playing', nl: 'Begin met spelen' }),
};

type Props = {
  /** The quest someone opened a link to, so the card says who sent what before asking for a name. */
  invite?: InvitePreview;
};

export function WelcomeCard({ invite }: Props) {
  const t = useText();
  const { locale } = useLocale();
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [colour, setColour] = useState<AvatarColour>(AvatarColour.Pink);

  const start = useMutation({
    mutationFn: startAsGuest,
    onSuccess: (session) => {
      saveSessionKey(session.key);
      queryClient.setQueryData(meKey, session.me);
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    start.mutate({ name, colour, language: locale === 'nl' ? Language.Nl : Language.En });
  }

  return (
    <form onSubmit={submit} className="w-full max-w-sm border-t-4 border-accent bg-night p-4 text-on-night shadow-[0_8px_24px_rgb(0_0_0/0.35)]">
      {invite && (
        <div className="mb-4 border-b border-night-line pb-4">
          <p className="flex items-center gap-2 text-[15px] text-on-night-muted">
            <Avatar name={invite.maker.name} colour={invite.maker.colour} emoji={invite.maker.emoji} className="size-7 text-base" />
            {t(texts.invited).replace('{name}', invite.maker.name)}
          </p>
          <p className="title mt-2 text-2xl break-words">{invite.title}</p>
          <p className="font-semibold text-accent">{t(texts.points).replace('{points}', String(invite.points))}</p>
        </div>
      )}
      <h2 className="title text-3xl">{t(texts.title)}</h2>
      <p className="mt-1">{invite ? t(texts.joinLead).replace('{name}', invite.maker.name) : t(texts.lead)}</p>
      <TextField
        className="mt-4"
        label={t(texts.name)}
        value={name}
        onChange={(event) => setName(event.target.value)}
        maxLength={30}
        autoComplete="nickname"
        required
      />
      <div className="mt-4">
        <ColourPicker value={colour} onChange={setColour} />
      </div>
      <div className="mt-4">
        <FormError error={start.error} />
      </div>
      <Button type="submit" className="mt-2 w-full" disabled={start.isPending}>
        {t(texts.start)}
      </Button>
    </form>
  );
}
