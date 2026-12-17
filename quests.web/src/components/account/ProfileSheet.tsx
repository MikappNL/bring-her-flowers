import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronRight, Home } from 'lucide-react';
import { updateMe } from '../../api/me';
import { meKey } from '../../hooks/useMe';
import { localized, useText } from '../../i18n/locale';
import { rankFor } from '../../lib/ranks';
import type { Me } from '../../types/api';
import { LanguageSwitch } from '../LanguageSwitch';
import { Button } from '../ui/Button';
import { FormError } from '../ui/FormError';
import { Sheet } from '../ui/Sheet';
import { TextField } from '../ui/TextField';
import { Avatar } from './Avatar';
import { ColourPicker } from './ColourPicker';
import { MapThemeSwitch } from './MapThemeSwitch';
import { SoundSwitch } from './SoundSwitch';
import { AccountSection } from './AccountSection';
import { MakerNote } from './MakerNote';

const texts = {
  title: localized({ en: 'Your profile', nl: 'Je profiel' }),
  name: localized({ en: 'Your name', nl: 'Je naam' }),
  emoji: localized({ en: 'Emoji (optional)', nl: 'Emoji (mag leeg)' }),
  emojiHint: localized({
    en: 'Shown instead of your first letter.',
    nl: 'Staat dan op de plek van je eerste letter.',
  }),
  language: localized({ en: 'Language', nl: 'Taal' }),
  points: localized({ en: '{points} points', nl: '{points} punten' }),
  toNext: localized({ en: '{points} more to {rank}', nl: 'Nog {points} tot {rank}' }),
  top: localized({ en: 'The highest rank there is.', nl: 'De hoogste rang die er is.' }),
  save: localized({ en: 'Save', nl: 'Opslaan' }),
  home: localized({ en: 'Your home', nl: 'Mijn huis' }),
  noHome: localized({ en: 'Not on the map yet', nl: 'Nog niet op de kaart' }),
  homeOnlyYou: localized({ en: 'Only you see it', nl: 'Alleen jij ziet het' }),
};

type Props = {
  me: Me;
  hasHome: boolean;
  onOpenHome: () => void;
  onClose: () => void;
};

export function ProfileSheet({ me, hasHome, onOpenHome, onClose }: Props) {
  const t = useText();
  const queryClient = useQueryClient();
  const [name, setName] = useState(me.name);
  const [emoji, setEmoji] = useState(me.emoji ?? '');
  const [colour, setColour] = useState(me.colour);
  const rank = rankFor(me.points);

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
          <div className="min-w-0 flex-1">
            <p className="title text-2xl break-words">{name}</p>
            <p className="flex gap-3 font-semibold">
              <span className="text-accent">{t(rank.name)}</span>
              <span className="tabular-nums">{t(texts.points).replace('{points}', String(me.points))}</span>
            </p>
          </div>
        </div>
        <div>
          <div className="h-2 bg-night-raised" aria-hidden="true">
            <div className="h-full bg-accent" style={{ width: `${Math.round(rank.progress * 100)}%` }} />
          </div>
          <p className="mt-1 text-[15px] text-on-night-muted">
            {rank.next
              ? t(texts.toNext).replace('{points}', String(rank.toNext)).replace('{rank}', t(rank.next.name))
              : t(texts.top)}
          </p>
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
        <MapThemeSwitch />
        <SoundSwitch />
        <FormError error={save.error} />
        <Button type="submit" disabled={save.isPending}>
          {t(texts.save)}
        </Button>
      </form>
      <button
        type="button"
        onClick={onOpenHome}
        className="mt-6 flex w-full cursor-pointer items-center gap-3 border-y border-night-line py-3 text-left hover:bg-night-raised"
      >
        <Home size={22} aria-hidden="true" className="shrink-0 text-on-night-muted" />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="font-semibold">{t(texts.home)}</span>
          <span className="text-[15px] text-on-night-muted">{t(hasHome ? texts.homeOnlyYou : texts.noHome)}</span>
        </span>
        <ChevronRight size={22} aria-hidden="true" className="shrink-0 text-on-night-muted" />
      </button>
      <AccountSection me={me} />
      <MakerNote />
    </Sheet>
  );
}
