import { useEffect } from 'react';
import { localized, useText } from '../../i18n/locale';
import { playQuestComplete } from '../../lib/sound';

const texts = {
  complete: localized({ en: 'Quest complete', nl: 'Quest voltooid' }),
  points: localized({ en: '+{points} points', nl: '+{points} punten' }),
};

type Props = { points: number; onClose: () => void };

/** The one moment of motion, and the one sound. Without motion it simply shows, for the same time, so nobody misses it. */
export function QuestComplete({ points, onClose }: Props) {
  const t = useText();

  useEffect(() => playQuestComplete(), []);

  useEffect(() => {
    const timer = setTimeout(onClose, 2200);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div role="status" className="pointer-events-none absolute inset-0 z-30 grid place-items-center p-6">
      <div className="motion-safe:animate-quest-complete border-y-4 border-accent bg-night px-8 py-5 text-center shadow-[0_8px_24px_rgb(0_0_0/0.35)]">
        <p className="title text-5xl">{t(texts.complete)}</p>
        <p className="title mt-1 text-3xl text-accent">{t(texts.points).replace('{points}', String(points))}</p>
      </div>
    </div>
  );
}
