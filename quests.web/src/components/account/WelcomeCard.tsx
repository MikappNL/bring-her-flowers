import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { startAsGuest } from '../../api/me';
import { meKey } from '../../hooks/useMe';
import { localized, useLocale, useText } from '../../i18n/locale';
import { saveSessionKey } from '../../lib/session';
import { AvatarColour, Language } from '../../types/api';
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
  start: localized({ en: 'Start playing', nl: 'Begin met spelen' }),
};

export function WelcomeCard() {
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
      <h2 className="title text-3xl">{t(texts.title)}</h2>
      <p className="mt-1">{t(texts.lead)}</p>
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
