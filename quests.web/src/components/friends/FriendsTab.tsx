import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, ChevronRight, UserPlus } from 'lucide-react';
import { acceptFriend, createFriendLink, declineFriend, unblock } from '../../api/friends';
import { friendsKey, useFriends } from '../../hooks/useFriends';
import { localized, useText } from '../../i18n/locale';
import { friendLink, linkOrigin } from '../../lib/invite';
import { isApp } from '../../native/platform';
import { canShare, share } from '../../native/share';
import type { Friend, FriendRequest } from '../../types/api';
import { Avatar } from '../account/Avatar';
import { Button } from '../ui/Button';
import { FormError } from '../ui/FormError';
import { useRankLine } from './useRankLine';

const texts = {
  lead: localized({
    en: 'Friends are people you know, whatever crew they are in. Send them a quest straight away.',
    nl: 'Vrienden zijn mensen die je kent, in welke crew ze ook zitten. Stuur ze direct een quest.',
  }),
  none: localized({
    en: 'No friends yet. Send a friend link, or ask someone from one of your crews.',
    nl: 'Nog geen vrienden. Stuur een vriendenlink, of vraag iemand uit een van je crews.',
  }),
  asks: localized({ en: '{name} wants to be friends', nl: '{name} wil vrienden worden' }),
  from: localized({ en: 'From {crew}', nl: 'Uit {crew}' }),
  accept: localized({ en: 'Accept', nl: 'Accepteren' }),
  decline: localized({ en: 'No, thanks', nl: 'Nee, liever niet' }),
  invite: localized({ en: 'Invite a friend', nl: 'Nodig een vriend uit' }),
  inviteHint: localized({ en: 'The link works once, for 7 days.', nl: 'De link werkt één keer, 7 dagen lang.' }),
  shareText: localized({ en: 'Be my friend on Questpin', nl: 'Word mijn vriend op Questpin' }),
  copied: localized({
    en: 'Link copied. Send it to one friend: it works once, for 7 days.',
    nl: 'Link gekopieerd. Stuur hem naar één vriend: hij werkt één keer, 7 dagen lang.',
  }),
  blocked: localized({ en: 'Blocked ({count})', nl: 'Geblokkeerd ({count})' }),
  unblock: localized({ en: 'Unblock {name}', nl: '{name} deblokkeren' }),
};

/** Who asked, your friends by name, and the friend link; a friend opens on a tap. */
export function FriendsTab({ onOpen }: { onOpen: (friend: Friend) => void }) {
  const t = useText();
  const friends = useFriends();
  const rankLine = useRankLine();
  const data = friends.data;

  return (
    <div className="flex flex-col">
      <p className="text-[15px] text-on-night-muted">{t(texts.lead)}</p>

      {data && data.requests.length > 0 && (
        <ul className="mt-4 flex flex-col gap-3">
          {data.requests.map((request) => (
            <li key={request.id}>
              <Request request={request} />
            </li>
          ))}
        </ul>
      )}

      {data?.friends.length === 0 && <p className="mt-4">{t(texts.none)}</p>}
      {data && data.friends.length > 0 && (
        <ul className="mt-4 flex flex-col">
          {data.friends.map((friend) => (
            <li key={friend.id} className="border-t border-night-line first:border-t-0">
              <button type="button" onClick={() => onOpen(friend)} className="flex w-full cursor-pointer items-center gap-3 py-2 text-left hover:bg-night-raised">
                <Avatar name={friend.name} colour={friend.colour} emoji={friend.emoji} className="size-10 text-xl" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="break-words">{friend.name}</span>
                  <span className="text-[15px] text-on-night-muted">{rankLine(friend.points)}</span>
                </span>
                <ChevronRight size={22} aria-hidden="true" className="shrink-0 text-on-night-muted" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <FormError error={friends.error} />

      <InviteFriend />

      {data && data.blocked.length > 0 && (
        <details className="mt-6 text-[15px]">
          <summary className="min-h-11 cursor-pointer py-2 text-on-night-muted">{t(texts.blocked).replace('{count}', String(data.blocked.length))}</summary>
          <ul className="flex flex-col">
            {data.blocked.map((person) => (
              <li key={person.id}>
                <Unblock id={person.id} name={person.name} />
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function Request({ request }: { request: FriendRequest }) {
  const t = useText();
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: friendsKey });
  const accept = useMutation({ mutationFn: () => acceptFriend(request.id), onSuccess: refresh });
  const decline = useMutation({ mutationFn: () => declineFriend(request.id), onSuccess: refresh });
  const busy = accept.isPending || decline.isPending;

  return (
    <div className="card-line bg-night-raised p-4">
      <div className="flex items-center gap-3">
        <Avatar name={request.from.name} colour={request.from.colour} emoji={request.from.emoji} className="size-10 text-xl" />
        <span className="flex min-w-0 flex-col">
          <span className="font-semibold break-words">{t(texts.asks).replace('{name}', request.from.name)}</span>
          {request.crewName && <span className="text-[15px] text-on-night-muted">{t(texts.from).replace('{crew}', request.crewName)}</span>}
        </span>
      </div>
      <div className="mt-2 -ml-2 flex flex-wrap gap-2">
        <Button variant="quiet" className="inline-flex items-center gap-2" onClick={() => accept.mutate()} disabled={busy}>
          <Check size={18} aria-hidden="true" />
          {t(texts.accept)}
        </Button>
        <Button variant="quiet" onClick={() => decline.mutate()} disabled={busy}>
          {t(texts.decline)}
        </Button>
      </div>
      <FormError error={accept.error ?? decline.error} />
    </div>
  );
}

function InviteFriend() {
  const t = useText();
  const [copied, setCopied] = useState(false);

  const invite = useMutation({
    mutationFn: createFriendLink,
    onSuccess: async (link) => {
      const url = friendLink(link.code, linkOrigin(isApp(), location.origin));
      if (canShare()) {
        await share({ title: 'Questpin', text: t(texts.shareText), url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
    },
  });

  return (
    <div className="mt-6 flex flex-col">
      <Button className="inline-flex items-center justify-center gap-2" onClick={() => invite.mutate()} disabled={invite.isPending}>
        <UserPlus size={20} aria-hidden="true" />
        {t(texts.invite)}
      </Button>
      <p aria-live="polite" className="mt-1 text-[15px] text-on-night-muted">
        {copied ? t(texts.copied) : t(texts.inviteHint)}
      </p>
      <FormError error={invite.error} />
    </div>
  );
}

function Unblock({ id, name }: { id: string; name: string }) {
  const t = useText();
  const queryClient = useQueryClient();
  const remove = useMutation({ mutationFn: () => unblock(id), onSuccess: () => queryClient.invalidateQueries({ queryKey: friendsKey }) });

  return (
    <Button variant="quiet" className="-ml-2" onClick={() => remove.mutate()} disabled={remove.isPending}>
      {t(texts.unblock).replace('{name}', name)}
    </Button>
  );
}
