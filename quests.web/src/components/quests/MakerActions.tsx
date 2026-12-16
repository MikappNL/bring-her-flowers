import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deleteQuest } from '../../api/quests';
import { questsKey } from '../../hooks/useQuests';
import { localized, useLocale, useText } from '../../i18n/locale';
import { seenByLine } from '../../lib/invite';
import type { Quest } from '../../types/api';
import { Button } from '../ui/Button';
import { FormError } from '../ui/FormError';
import { Avatar } from '../account/Avatar';
import { ShareButton } from './ShareButton';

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

/** Who sees the quest and what the maker can do with it; removing asks once more, in place. */
export function MakerActions({ quest, onEdit, onRemoved }: Props) {
  const t = useText();
  const { locale } = useLocale();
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
    <div className="mt-3 border-t border-night-line pt-3">
      <div className="flex items-center gap-2 text-[15px] text-on-night-muted">
        {quest.invitees.length > 0 && (
          <span className="flex -space-x-1">
            {quest.invitees.slice(0, 4).map((person) => (
              <Avatar key={person.id} name={person.name} colour={person.colour} emoji={person.emoji} className="size-7 text-base ring-2 ring-night" />
            ))}
          </span>
        )}
        <p>{seenByLine(quest.invitees, locale)}</p>
      </div>
      <FormError error={remove.error} />
      {confirming ? (
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="quiet" onClick={() => remove.mutate()} disabled={remove.isPending}>
            {t(texts.sure)}
          </Button>
        </div>
      ) : (
        <div className="mt-1 flex flex-wrap gap-2">
          {quest.shareCode && <ShareButton title={quest.title} code={quest.shareCode} />}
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
