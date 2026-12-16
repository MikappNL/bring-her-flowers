import { useMutation, useQueryClient } from '@tanstack/react-query';
import { completeQuest } from '../../api/quests';
import { wakeSound } from '../../lib/sound';
import { meKey } from '../../hooks/useMe';
import { questsKey } from '../../hooks/useQuests';
import { localized, useText } from '../../i18n/locale';
import type { Quest } from '../../types/api';
import { Button } from '../ui/Button';
import { FormError } from '../ui/FormError';

const texts = {
  done: localized({ en: 'Done it!', nl: 'Gedaan!' }),
};

type Props = { questId: string; onCompleted: (quest: Quest) => void };

/** The one main action on someone else's open quest. */
export function CompleteButton({ questId, onCompleted }: Props) {
  const t = useText();
  const queryClient = useQueryClient();

  const complete = useMutation({
    mutationFn: () => completeQuest(questId),
    onSuccess: async (quest) => {
      onCompleted(quest);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: questsKey }),
        queryClient.invalidateQueries({ queryKey: meKey }),
      ]);
    },
    // Someone else may have been first; the list then shows who.
    onError: () => queryClient.invalidateQueries({ queryKey: questsKey }),
  });

  return (
    <div className="mt-3 border-t border-night-line pt-3">
      <FormError error={complete.error} />
      <Button className="mt-1 w-full" onClick={() => {
          wakeSound();
          complete.mutate();
        }} disabled={complete.isPending}>
        {t(texts.done)}
      </Button>
    </div>
  );
}
