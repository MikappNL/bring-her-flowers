import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deleteQuest } from '../../api/quests';
import { questsKey } from '../../hooks/useQuests';
import { localized, useText } from '../../i18n/locale';
import type { Quest } from '../../types/api';
import { Button } from '../ui/Button';
import { FormError } from '../ui/FormError';

const texts = {
  edit: localized({ en: 'Change', nl: 'Aanpassen' }),
  remove: localized({ en: 'Remove', nl: 'Weghalen' }),
  sure: localized({ en: 'Yes, remove this quest', nl: 'Ja, haal deze quest weg' }),
};

type Props = {
  quest: Quest;
  onEdit: () => void;
  onRemoved: () => void;
};

/** What the maker can do with their own quest; removing asks once more, in place. */
export function MakerActions({ quest, onEdit, onRemoved }: Props) {
  const t = useText();
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);

  const remove = useMutation({
    mutationFn: () => deleteQuest(quest.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: questsKey });
      onRemoved();
    },
  });

  return (
    <div className="mt-3 border-t border-night-line pt-2">
      <FormError error={remove.error} />
      {confirming ? (
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="quiet" onClick={() => remove.mutate()} disabled={remove.isPending}>
            {t(texts.sure)}
          </Button>
        </div>
      ) : (
        <div className="flex gap-2">
          <Button variant="quiet" onClick={onEdit}>
            {t(texts.edit)}
          </Button>
          <Button variant="quiet" onClick={() => setConfirming(true)}>
            {t(texts.remove)}
          </Button>
        </div>
      )}
    </div>
  );
}
