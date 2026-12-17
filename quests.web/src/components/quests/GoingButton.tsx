import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check } from 'lucide-react';
import { goToQuest, notGoingToQuest } from '../../api/quests';
import { questsKey } from '../../hooks/useQuests';
import { localized, useText } from '../../i18n/locale';
import type { Person, Quest } from '../../types/api';
import { Button } from '../ui/Button';
import { FormError } from '../ui/FormError';

const texts = {
  imIn: localized({ en: "I'm in", nl: 'Ik ben erbij' }),
  youreIn: localized({ en: "You're in", nl: 'Je bent erbij' }),
  notAfterAll: localized({ en: "Can't make it", nl: 'Toch niet' }),
};

type Props = {
  quest: Pick<Quest, 'id' | 'going' | 'goingByMe'>;
  /** The person looking, so the card's line names them at once. */
  me: Person;
};

/**
 * "Ik ben erbij" on an event before it starts: the one main action then, since there is nothing to tick off yet. It
 * shows at once and goes back if the API says no; taking it back is a quiet framed button, like Route.
 */
export function GoingButton({ quest, me }: Props) {
  const t = useText();
  const queryClient = useQueryClient();

  const toggle = useMutation({
    mutationFn: (going: boolean) => (going ? goToQuest(quest.id) : notGoingToQuest(quest.id)),
    onMutate: async (going) => {
      await queryClient.cancelQueries({ queryKey: questsKey });
      const before = queryClient.getQueryData<Quest[]>(questsKey);
      const others = quest.going.filter((person) => person.id !== me.id);
      replace({ ...quest, goingByMe: going, going: going ? [...others, me] : others });
      return { before };
    },
    onError: (_error, _going, context) => queryClient.setQueryData(questsKey, context?.before),
    onSuccess: (updated) => replace(updated),
  });

  function replace(changed: Pick<Quest, 'id' | 'going' | 'goingByMe'>) {
    queryClient.setQueryData<Quest[]>(questsKey, (quests) =>
      quests?.map((q) => (q.id === changed.id ? { ...q, going: changed.going, goingByMe: changed.goingByMe } : q)),
    );
  }

  return (
    <div className="mt-3">
      <FormError error={toggle.error} />
      {quest.goingByMe ? (
        <div className="flex items-center gap-3">
          <p className="flex min-w-0 flex-1 items-center gap-2 font-semibold">
            <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center bg-accent text-on-accent">
              <Check size={18} strokeWidth={3} />
            </span>
            {t(texts.youreIn)}
          </p>
          <button
            type="button"
            onClick={() => toggle.mutate(false)}
            disabled={toggle.isPending}
            className="inline-flex min-h-11 shrink-0 cursor-pointer items-center border border-night-line px-3 text-[15px] font-semibold text-on-night hover:border-on-night-muted disabled:cursor-wait disabled:opacity-70"
          >
            {t(texts.notAfterAll)}
          </button>
        </div>
      ) : (
        <Button className="w-full" onClick={() => toggle.mutate(true)} disabled={toggle.isPending}>
          {t(texts.imIn)}
        </Button>
      )}
    </div>
  );
}
