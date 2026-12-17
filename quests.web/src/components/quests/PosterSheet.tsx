import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { localized, useLocale, useText } from '../../i18n/locale';
import { linkOrigin, questLink } from '../../lib/invite';
import { drawPoster, posterFileName } from '../../lib/poster';
import { timeLine } from '../../lib/questTime';
import { isApp } from '../../native/platform';
import type { Quest } from '../../types/api';
import { Sheet } from '../ui/Sheet';

const texts = {
  title: localized({ en: 'Poster', nl: 'Poster' }),
  lead: localized({
    en: 'Print it on A5 or A4 and hang it where the quest is. Whoever scans the code can do it.',
    nl: 'Print hem op A5 of A4 en hang hem op bij de quest. Wie de code scant, kan meedoen.',
  }),
  alt: localized({ en: 'Poster with the quest and its QR code', nl: 'Poster met de quest en de QR-code' }),
  download: localized({ en: 'Download poster', nl: 'Poster downloaden' }),
  inApp: localized({
    en: 'To print it, open your quest on questpin.nl on a computer, or take a screenshot.',
    nl: 'Om hem te printen open je je quest op questpin.nl op een computer, of maak je een screenshot.',
  }),
  permission: localized({
    en: 'Ask the place first before you hang it up.',
    nl: 'Vraag het de zaak eerst voordat je hem ophangt.',
  }),
};

type Props = { quest: Pick<Quest, 'title' | 'points' | 'maker' | 'shareCode' | 'onlyAtSpot' | 'startsOn' | 'endsOn'>; onClose: () => void };

/** The public quest's poster, drawn once on opening; the website downloads it, the app shows how to get it. */
export function PosterSheet({ quest, onClose }: Props) {
  const t = useText();
  const { locale } = useLocale();
  const [poster, setPoster] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    const when = timeLine({ startsOn: quest.startsOn, endsOn: quest.endsOn }, locale, new Date(), false);
    const url = questLink(quest.shareCode!, linkOrigin(isApp(), location.origin));
    void drawPoster({ title: quest.title, points: quest.points, maker: quest.maker.name, onlyAtSpot: quest.onlyAtSpot, when, url, locale }).then((canvas) => {
      if (current) setPoster(canvas.toDataURL('image/png'));
    });
    return () => {
      current = false;
    };
  }, [quest.title, quest.points, quest.maker.name, quest.onlyAtSpot, quest.startsOn, quest.endsOn, quest.shareCode, locale]);

  return (
    <Sheet title={t(texts.title)} onClose={onClose}>
      <p className="text-[15px] text-on-night-muted">{t(texts.lead)}</p>
      <div className="mx-auto mt-4 aspect-[1240/1748] w-full max-w-64 border border-night-line bg-night-raised">
        {poster && <img src={poster} alt={t(texts.alt)} className="size-full" />}
      </div>
      {isApp() ? (
        <p className="mt-4 text-[15px]">{t(texts.inApp)}</p>
      ) : (
        <a
          href={poster ?? undefined}
          download={posterFileName(quest.title)}
          aria-disabled={!poster}
          className="title mt-4 flex min-h-12 items-center justify-center gap-2 main-action px-5 text-xl aria-disabled:opacity-70"
        >
          <Download size={20} aria-hidden="true" />
          {t(texts.download)}
        </a>
      )}
      <p className="mt-3 text-[15px] text-on-night-muted">{t(texts.permission)}</p>
    </Sheet>
  );
}
