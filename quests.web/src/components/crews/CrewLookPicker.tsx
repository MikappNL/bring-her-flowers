import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { setCrewLook } from '../../api/crews';
import { crewsKey } from '../../hooks/useCrews';
import { localized, useText } from '../../i18n/locale';
import { avatarBackgrounds } from '../../lib/avatar';
import { crewColourNames, crewEmblemIcons, crewEmblemNames } from '../../lib/crewLook';
import { crewColours, CrewEmblem, type Crew } from '../../types/api';
import { Button } from '../ui/Button';
import { FormError } from '../ui/FormError';
import { CrewMark } from './CrewMark';

const texts = {
  colour: localized({ en: 'Colour', nl: 'Kleur' }),
  emblem: localized({ en: 'Emblem', nl: 'Embleem' }),
  hint: localized({
    en: 'Everyone in the crew sees it on the crew’s quests on the map.',
    nl: 'Iedereen in de crew ziet het bij de quests van de crew op de kaart.',
  }),
  save: localized({ en: 'Save', nl: 'Opslaan' }),
  cancel: localized({ en: 'Cancel', nl: 'Annuleren' }),
};

const emblems = Object.values(CrewEmblem);
// The radio itself stays for keyboards and screen readers; the square around it shows the choice.
const choice = 'grid size-11 cursor-pointer place-items-center has-checked:outline-3 has-checked:outline-offset-2 has-checked:outline-on-night has-focus-visible:outline-3 has-focus-visible:outline-accent';

/** The captain picks the crew's colour and emblem, with the mark as it will look on the map above the choices. */
export function CrewLookPicker({ crew, onDone }: { crew: Crew; onDone: () => void }) {
  const t = useText();
  const queryClient = useQueryClient();
  const [colour, setColour] = useState(crew.colour);
  const [emblem, setEmblem] = useState(crew.emblem);

  const save = useMutation({
    mutationFn: () => setCrewLook(crew.id, colour, emblem),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: crewsKey });
      onDone();
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    save.mutate();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <CrewMark look={{ colour, emblem }} className="size-12" iconSize={26} />
        <p className="text-[15px] text-on-night-muted">{t(texts.hint)}</p>
      </div>
      <fieldset>
        <legend className="mb-2 text-[15px] text-on-night-muted">{t(texts.colour)}</legend>
        <div className="flex flex-wrap gap-2">
          {crewColours.map((option) => (
            <label key={option} className={`${choice} ${avatarBackgrounds[option]}`}>
              <input type="radio" name="colour" value={option} checked={colour === option} onChange={() => setColour(option)} aria-label={t(crewColourNames[option])} className="sr-only" />
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-[15px] text-on-night-muted">{t(texts.emblem)}</legend>
        <div className="flex flex-wrap gap-2">
          {emblems.map((option) => {
            const Icon = crewEmblemIcons[option];
            return (
              <label key={option} className={`${choice} bg-night-raised text-on-night`}>
                <input type="radio" name="emblem" value={option} checked={emblem === option} onChange={() => setEmblem(option)} aria-label={t(crewEmblemNames[option])} className="sr-only" />
                <Icon size={20} aria-hidden="true" />
              </label>
            );
          })}
        </div>
      </fieldset>
      <FormError error={save.error} />
      <div className="-ml-2 flex gap-2">
        <Button variant="quiet" type="submit" disabled={save.isPending}>
          {t(texts.save)}
        </Button>
        <Button variant="quiet" onClick={onDone}>
          {t(texts.cancel)}
        </Button>
      </div>
    </form>
  );
}
