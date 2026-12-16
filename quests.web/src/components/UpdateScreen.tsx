import { localized, useText } from '../i18n/locale';

const texts = {
  fetching: localized({ en: 'Getting the new version', nl: 'Nieuwe versie ophalen' }),
};

/**
 * Over the whole app while a new web layer found at the start comes in. It carries on from Android's start screen,
 * which shows the app icon in the middle on night blue: the same pin in the same place, so only the bar appears.
 */
export function UpdateScreen({ progress }: { progress: number }) {
  const t = useText();
  const percent = Math.round(Math.min(1, Math.max(0, progress)) * 100);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-night">
      {/* The launcher icon's own drawing (android/…/ic_launcher_foreground.xml): 108 units, shown 240px wide. */}
      <svg viewBox="0 0 108 108" className="size-60" aria-hidden="true">
        <path
          className="fill-accent"
          d="M54 25c-9.7 0-17.6 7.5-17.6 17.2C36.4 55 54 74 54 74s17.6-19 17.6-31.8C71.6 32.5 63.7 25 54 25z"
        />
        <path className="fill-night" d="M54 32.6l3.1 6.3 6.9 1-5 4.9 1.2 6.9-6.2-3.3-6.2 3.3 1.2-6.9-5-4.9 6.9-1z" />
      </svg>
      <div role="status" className="absolute inset-x-0 top-[calc(50%+8rem)] flex flex-col items-center gap-3">
        <div className="h-1 w-40 bg-night-line" aria-hidden="true">
          <div className="h-full bg-accent motion-safe:transition-[width]" style={{ width: `${percent}%` }} />
        </div>
        <p className="text-[15px] text-on-night-muted">{t(texts.fetching)}</p>
      </div>
    </div>
  );
}
