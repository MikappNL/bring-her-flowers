import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateMe } from '../../api/me';
import { meKey } from '../../hooks/useMe';
import { localized, useText } from '../../i18n/locale';
import type { Me } from '../../types/api';
import { LanguageSwitch } from '../LanguageSwitch';
import { Button } from '../ui/Button';
import { FormError } from '../ui/FormError';
import { Sheet } from '../ui/Sheet';
import { TextField } from '../ui/TextField';
import { Avatar } from './Avatar';
import { ColourPicker } from './ColourPicker';
import { CrewList } from './CrewList';

const texts = {
  title: localized({ en: 'Your profile', nl: 'Je profiel' }),
  name: localized({ en: 'Your name', nl: 'Je naam' }),
  emoji: localized({ en: 'Emoji (optional)', nl: 'Emoji (mag leeg)' }),
  emojiHint: localized({
    en: 'Shown instead of your first letter.',
    nl: 'Staat dan op de plek van je eerste letter.',
  }),
  language: localized({ en: 'Language', nl: 'Taal' }),
  save: localized({ en: 'Save', nl: 'Opslaan' }),
};

type Props = {
  me: Me;
  onClose: () => void;
};

export function ProfileSheet({ me, onClose }: Props) {
  const t = useText();
  const queryClient = useQueryClient();
  const [name, setName] = useState(me.name);
  const [emoji, setEmoji] = useState(me.emoji ?? '');
  const [colour, setColour] = useState(me.colour);

  const save = useMutation({
    mutationFn: updateMe,
    onSuccess: (updated) => queryClient.setQueryData(meKey, updated),
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    save.mutate({ name, colour, emoji, setEmoji: true }, { onSuccess: onClose });
  }

  return (
    <Sheet title={t(texts.title)} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <Avatar name={name} colour={colour} emoji={emoji} className="size-16 text-4xl" />
          <p className="title text-2xl">{name}</p>
        </div>
        <TextField label={t(texts.name)} value={name} onChange={(event) => setName(event.target.value)} maxLength={30} required />
        <TextField
          label={t(texts.emoji)}
          hint={t(texts.emojiHint)}
          value={emoji}
          onChange={(event) => setEmoji(event.target.value)}
          maxLength={16}
        />
        <ColourPicker value={colour} onChange={setColour} />
        <div>
          <p className="mb-2 text-[15px] text-on-night-muted">{t(texts.language)}</p>
          {/* The language switches at once and is kept on the account, so every device of theirs follows. */}
          <LanguageSwitch
            onChange={(locale) =>
              updateMe({ language: locale === 'nl' ? 'Nl' : 'En' }).then((updated) => queryClient.setQueryData(meKey, updated))
            }
          />
        </div>
        <FormError error={save.error} />
        <Button type="submit" disabled={save.isPending}>
          {t(texts.save)}
        </Button>
      </form>
      <CrewList />
    </Sheet>
  );
}
