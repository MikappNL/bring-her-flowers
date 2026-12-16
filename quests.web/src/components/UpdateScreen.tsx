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
          transform="translate(18.8 18.8) scale(2.2)"
          fillRule="evenodd"
          className="fill-accent"
          d="M16 5c-4.4 0-8 3.4-8 7.8C8 18.6 16 27 16 27s8-8.4 8-14.2C24 8.4 20.4 5 16 5zM12.8 12.6a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0-6.4 0z"
        />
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
