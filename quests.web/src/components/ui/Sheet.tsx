import { useEffect, useRef, type ReactNode } from 'react';
import { ArrowLeft, X } from 'lucide-react';
import { localized, useText } from '../../i18n/locale';

const texts = {
  close: localized({ en: 'Close', nl: 'Sluiten' }),
};

type Props = {
  title: string;
  onClose: () => void;
  /** A page inside the sheet: an arrow before the title, which Escape and Android's back button follow too. */
  back?: { label: string; onBack: () => void };
  children: ReactNode;
};

/**
 * A panel over the map: from the bottom on a phone, on the right on a computer. A native modal dialog, so the browser
 * keeps focus inside and closes it on Escape.
 */
export function Sheet({ title, onClose, back, children }: Props) {
  const t = useText();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        (back?.onBack ?? onClose)();
      }}
      className="fixed inset-x-0 top-auto bottom-0 m-0 max-h-[90dvh] w-full max-w-none overflow-y-auto border-t-4 border-accent bg-night p-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-on-night backdrop:bg-night/60 md:inset-y-0 md:right-0 md:left-auto md:h-full md:max-h-none md:w-96 md:border-t-0 md:border-l-4"
    >
      <header className="mb-4 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-1">
          {back && (
            <button type="button" onClick={back.onBack} aria-label={back.label} className="-ml-3 grid size-11 shrink-0 cursor-pointer place-items-center text-on-night-muted hover:text-on-night">
              <ArrowLeft size={24} aria-hidden="true" />
            </button>
          )}
          <h2 className="title min-w-0 text-3xl break-words">{title}</h2>
        </div>
        <button type="button" onClick={onClose} aria-label={t(texts.close)} className="grid size-11 cursor-pointer place-items-center text-on-night-muted hover:text-on-night">
          <X size={24} aria-hidden="true" />
        </button>
      </header>
      {children}
    </dialog>
  );
}
