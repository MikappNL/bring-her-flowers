import { useState } from 'react';
import { Share2 } from 'lucide-react';
import { localized, useText } from '../../i18n/locale';
import { questLink } from '../../lib/invite';
import { Button } from '../ui/Button';

const texts = {
  share: localized({ en: 'Share', nl: 'Delen' }),
  text: localized({ en: 'A quest for you: {title}', nl: 'Een quest voor jou: {title}' }),
  copied: localized({
    en: 'Link copied. Send it to who should see the quest.',
    nl: 'Link gekopieerd. Stuur hem naar wie de quest moet zien.',
  }),
};

type Props = { title: string; code: string };

/** Sends the quest's link: the phone's share sheet where there is one, else a copy to paste in a chat. */
export function ShareButton({ title, code }: Props) {
  const t = useText();
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = questLink(code, location.origin);
    if (navigator.share) {
      // Closing the share sheet rejects; that is a choice, not an error.
      await navigator.share({ title, text: t(texts.text).replace('{title}', title), url }).catch(() => {});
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
        {copied ? t(texts.copied) : ''}
      </p>
    </>
  );
}
