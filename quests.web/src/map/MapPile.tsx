import { localized, useText } from '../i18n/locale';

const texts = {
  label: localized({ en: '{count} on this spot. Zoom in to see them.', nl: '{count} op deze plek. Zoom in om ze te zien.' }),
};

/** Many markers close together, while zooming in can still part them: a stack with their count, and a tap zooms in. */
export function MapPile({ count, onOpen }: { count: number; onOpen: () => void }) {
  const t = useText();
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={t(texts.label).replace('{count}', String(count))}
      className="relative grid size-12 cursor-pointer place-items-center"
    >
      {/* Two tiles peeking out behind it say "more than one" without a word. */}
      <span aria-hidden="true" className="absolute inset-0 translate-x-1.5 -translate-y-1.5 border border-night-line bg-night" />
      <span aria-hidden="true" className="absolute inset-0 translate-x-0.75 -translate-y-0.75 border border-night-line bg-night" />
      <span
        aria-hidden="true"
        className="title relative grid size-full place-items-center border-t-4 border-accent bg-night text-2xl text-on-night shadow-[0_3px_8px_rgb(0_0_0/0.35)]"
      >
        {count}
      </span>
    </button>
  );
}
