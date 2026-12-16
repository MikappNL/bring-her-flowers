import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { removeFromCrew } from '../../api/crew';
import { crewKey, useCrew } from '../../hooks/useCrew';
import { questsKey } from '../../hooks/useQuests';
import { localized, useText } from '../../i18n/locale';
import { Button } from '../ui/Button';
import { FormError } from '../ui/FormError';
import { Avatar } from './Avatar';

const texts = {
  title: localized({ en: 'Your crew', nl: 'Je crew' }),
  empty: localized({
    en: 'Nobody yet. Share a quest and whoever opens the link joins your crew.',
    nl: 'Nog niemand. Deel een quest, en wie de link opent komt in je crew.',
  }),
  remove: localized({ en: 'Remove', nl: 'Weghalen' }),
  sure: localized({ en: 'Yes, remove {name}', nl: 'Ja, haal {name} weg' }),
  sureHint: localized({
    en: 'You no longer see each other’s quests.',
    nl: 'Jullie zien dan elkaars quests niet meer.',
  }),
};

/** The people someone can send quests to; removing one ends it for both, so it asks once more, in place. */
export function CrewList() {
  const t = useText();
  const queryClient = useQueryClient();
  const crew = useCrew();
  const [confirming, setConfirming] = useState<string | null>(null);

  const remove = useMutation({
    mutationFn: removeFromCrew,
    onSuccess: async () => {
      setConfirming(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: crewKey }),
        queryClient.invalidateQueries({ queryKey: questsKey }),
      ]);
    },
  });

  return (
    <section className="mt-6 border-t border-night-line pt-4">
      <h3 className="title text-xl">{t(texts.title)}</h3>
      {crew.data?.length === 0 && <p className="mt-1 text-[15px] text-on-night-muted">{t(texts.empty)}</p>}
      <ul className="mt-2 flex flex-col">
        {crew.data?.map((person) => (
          <li key={person.id} className="flex flex-wrap items-center gap-3 border-b border-night-line py-2">
            <Avatar name={person.name} colour={person.colour} emoji={person.emoji} className="size-9 text-xl" />
            <span className="min-w-0 flex-1 break-words">{person.name}</span>
            {confirming === person.id ? (
              <div className="basis-full">
                <p className="text-[15px] text-on-night-muted">{t(texts.sureHint)}</p>
                <Button variant="quiet" onClick={() => remove.mutate(person.id)} disabled={remove.isPending}>
                  {t(texts.sure).replace('{name}', person.name)}
                </Button>
              </div>
            ) : (
              <Button variant="quiet" onClick={() => setConfirming(person.id)}>
                {t(texts.remove)}
              </Button>
            )}
          </li>
        ))}
      </ul>
      <FormError error={remove.error ?? crew.error} />
    </section>
  );
}
