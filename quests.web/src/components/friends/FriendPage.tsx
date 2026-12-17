import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { block, crewForFriend, removeFriend } from '../../api/friends';
import { crewsKey } from '../../hooks/useCrews';
import { friendsKey } from '../../hooks/useFriends';
import { localized, useText } from '../../i18n/locale';
import type { Crew, Friend } from '../../types/api';
import { Avatar } from '../account/Avatar';
import { Button } from '../ui/Button';
import { FormError } from '../ui/FormError';
import { useRankLine } from './useRankLine';

const texts = {
  questFor: localized({ en: 'Quest for {name}', nl: 'Quest voor {name}' }),
  questHint: localized({
    en: 'It goes in a crew you share, or in a new crew for the two of you.',
    nl: 'Hij komt in een crew die jullie delen, of in een nieuwe crew voor jullie twee.',
  }),
  remove: localized({ en: 'Remove friend', nl: 'Vriend weghalen' }),
  sureRemove: localized({ en: 'Yes, remove {name}', nl: 'Ja, haal {name} weg' }),
  removeNote: localized({
    en: '{name} is not told. Your crews and quests stay as they are.',
    nl: '{name} krijgt geen bericht. Jullie crews en quests blijven zoals ze zijn.',
  }),
  block: localized({ en: 'Block', nl: 'Blokkeren' }),
  sureBlock: localized({ en: 'Yes, block {name}', nl: 'Ja, blokkeer {name}' }),
  blockNote: localized({
    en: '{name} is not told, and can no longer ask you to be friends. Your crews stay as they are.',
    nl: '{name} krijgt geen bericht en kan je niet meer als vriend vragen. Jullie crews blijven zoals ze zijn.',
  }),
};

type Props = {
  friend: Friend;
  /** The crew the quest goes to is ready; the map takes over to pick the place. */
  onQuestFor: (crew: Crew, friend: Friend) => void;
  /** Removed or blocked: back to the list. */
  onGone: () => void;
};

export function FriendPage({ friend, onQuestFor, onGone }: Props) {
  const t = useText();
  const queryClient = useQueryClient();
  const rankLine = useRankLine();
  const [confirming, setConfirming] = useState<'remove' | 'block' | null>(null);
  const name = (text: string) => text.replaceAll('{name}', friend.name);

  const crewFor = useMutation({
    mutationFn: () => crewForFriend(friend.id),
    onSuccess: async (crew) => {
      await queryClient.invalidateQueries({ queryKey: crewsKey });
      onQuestFor(crew, friend);
    },
  });

  const end = useMutation({
    mutationFn: (how: 'remove' | 'block') => (how === 'remove' ? removeFriend(friend.id) : block(friend.id)),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: friendsKey });
      onGone();
    },
  });

  return (
    <div className="flex flex-col">
      <div className="-mt-2 flex items-center gap-3">
        <Avatar name={friend.name} colour={friend.colour} emoji={friend.emoji} className="size-14 text-3xl" />
        <span className="text-on-night-muted">{rankLine(friend.points)}</span>
      </div>

      <div className="mt-6 flex flex-col">
        <Button className="inline-flex items-center justify-center gap-2" onClick={() => crewFor.mutate()} disabled={crewFor.isPending}>
          <Plus size={20} aria-hidden="true" />
          {name(t(texts.questFor))}
        </Button>
        <p className="mt-1 text-[15px] text-on-night-muted">{t(texts.questHint)}</p>
        <FormError error={crewFor.error} />
      </div>

      <div className="mt-8 flex flex-col">
        {confirming ? (
          <div role="alert">
            <p className="text-[15px]">{name(t(confirming === 'remove' ? texts.removeNote : texts.blockNote))}</p>
            <div className="-ml-2 flex flex-wrap gap-2">
              <Button variant="quiet" onClick={() => end.mutate(confirming)} disabled={end.isPending}>
                {name(t(confirming === 'remove' ? texts.sureRemove : texts.sureBlock))}
              </Button>
            </div>
          </div>
        ) : (
          <>
            <Button variant="quiet" className="-ml-2 self-start" onClick={() => setConfirming('remove')}>
              {t(texts.remove)}
            </Button>
            <Button variant="quiet" className="-ml-2 self-start" onClick={() => setConfirming('block')}>
              {t(texts.block)}
            </Button>
          </>
        )}
        <FormError error={end.error} />
      </div>
    </div>
  );
}
