import { useState } from 'react';
import { Share2 } from 'lucide-react';
import { localized, useText } from '../../i18n/locale';
import { crewLink, questLink } from '../../lib/invite';
import { Button } from '../ui/Button';

const texts = {
  share: localized({ en: 'Share', nl: 'Delen' }),
  quest: localized({ en: 'A quest for you: {title}', nl: 'Een quest voor jou: {title}' }),
  crew: localized({ en: 'Join {title} on Questpin', nl: 'Doe mee met {title} op Questpin' }),
  questCopied: localized({
    en: 'Link copied. Send it to who should see the quest.',
    nl: 'Link gekopieerd. Stuur hem naar wie de quest moet zien.',
  }),
  crewCopied: localized({
    en: 'Link copied. Whoever opens it joins this crew.',
    nl: 'Link gekopieerd. Wie hem opent, komt in deze crew.',
  }),
};

/** A quest's or a crew's link: the phone's share sheet where there is one, else a copy to paste in a chat. */
type Props = { kind: 'quest' | 'crew'; title: string; code: string };

export function ShareButton({ kind, title, code }: Props) {
  const t = useText();
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = kind === 'quest' ? questLink(code, location.origin) : crewLink(code, location.origin);
    if (navigator.share) {
      // Closing the share sheet rejects; that is a choice, not an error.
      await navigator.share({ title, text: t(kind === 'quest' ? texts.quest : texts.crew).replace('{title}', title), url }).catch(() => {});
      return;
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
  }

  return (
    <>
      <Button variant="quiet" className="inline-flex items-center gap-1.5" onClick={share}>
        <Share2 size={16} aria-hidden="true" />
        {t(texts.share)}
      </Button>
      <p aria-live="polite" className="basis-full px-2 text-[15px] text-on-night-muted empty:hidden">
        {copied ? t(kind === 'quest' ? texts.questCopied : texts.crewCopied) : ''}
      </p>
    </>
  );
}
