import { useState } from 'react';
import { QrCode } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { reopenQuest } from '../../api/quests';
import { questsKey } from '../../hooks/useQuests';
import { localized, useLocale, useText } from '../../i18n/locale';
import { seenByLine } from '../../lib/invite';
import type { Quest } from '../../types/api';
import { Button } from '../ui/Button';
import { FormError } from '../ui/FormError';
import { Avatar } from '../account/Avatar';
import { PosterSheet } from './PosterSheet';
import { ShareButton } from './ShareButton';

const texts = {
  edit: localized({ en: 'Change', nl: 'Aanpassen' }),
  remove: localized({ en: 'Remove', nl: 'Weghalen' }),
  reopen: localized({ en: 'Open again', nl: 'Weer openzetten' }),
  sureReopen: localized({
    en: 'Yes, open it again ({name} loses {points} points)',
    nl: 'Ja, zet hem weer open ({name} verliest {points} punten)',
  }),
  sureReopenAll: localized({
    en: 'Yes, open it again (everyone who did it loses {points} points)',
    nl: 'Ja, zet hem weer open (iedereen die hem deed verliest {points} punten)',
  }),
  poster: localized({ en: 'Poster', nl: 'Poster' }),
  publicOnly: localized({ en: 'Anyone with the QR code', nl: 'Iedereen met de QR-code' }),
  publicSeen: localized({
    en: 'Anyone with the QR code, and everyone in {crew}',
    nl: 'Iedereen met de QR-code, en iedereen in {crew}',
  }),
};

type Props = {
  quest: Quest;
  /** The name of the quest's crew, said when the whole crew sees it. */
  crewName: string | null;
  onEdit: () => void;
  /** Takes the quest away at once; the map then offers to undo it. */
  onRemove: () => void;
};

/** Who sees the quest and what the maker can do with it; opening it again asks once more, in place. */
export function MakerActions({ quest, crewName, onEdit, onRemove }: Props) {
  const t = useText();
  const { locale } = useLocale();
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState<'reopen' | null>(null);
  const [posterOpen, setPosterOpen] = useState(false);

  const reopen = useMutation({
    mutationFn: () => reopenQuest(quest.id),
    onSuccess: async () => {
      setConfirming(null);
      await queryClient.invalidateQueries({ queryKey: questsKey });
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
        <p>
          {quest.isPublic
            ? crewName
              ? t(texts.publicSeen).replace('{crew}', crewName)
              : t(texts.publicOnly)
            : seenByLine(quest.invitees, quest.forWholeCrew ? (crewName ?? '') : null, locale)}
        </p>
      </div>
      <FormError error={reopen.error} />
      {confirming === 'reopen' && (
        <Button variant="quiet" onClick={() => reopen.mutate()} disabled={reopen.isPending}>
          {(quest.completedBy ? t(texts.sureReopen).replace('{name}', quest.completedBy.name) : t(texts.sureReopenAll)).replace('{points}', String(quest.points))}
        </Button>
      )}
      {confirming === null && (
        <div className="mt-1 flex flex-wrap gap-2">
          {quest.isPublic && quest.shareCode && (
            <Button variant="quiet" className="inline-flex items-center gap-1.5" onClick={() => setPosterOpen(true)}>
              <QrCode size={16} aria-hidden="true" />
              {t(texts.poster)}
            </Button>
          )}
          {quest.shareCode && <ShareButton kind="quest" title={quest.title} code={quest.shareCode} />}
          <Button variant="quiet" onClick={onEdit}>
            {t(texts.edit)}
          </Button>
          {(quest.completedBy || quest.completionCount > 0 || quest.completions.length > 0) && (
            <Button variant="quiet" onClick={() => setConfirming('reopen')}>
              {t(texts.reopen)}
            </Button>
          )}
          <Button variant="quiet" onClick={onRemove}>
            {t(texts.remove)}
          </Button>
        </div>
      )}
      {posterOpen && <PosterSheet quest={quest} onClose={() => setPosterOpen(false)} />}
    </div>
  );
}
