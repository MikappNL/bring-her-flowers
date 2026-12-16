import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { localized, useText } from '../../i18n/locale';

const texts = {
  close: localized({ en: 'Close', nl: 'Sluiten' }),
};

type Props = {
  title: string;
  onClose: () => void;
  children: ReactNode;
};

/**
 * A panel over the map: from the bottom on a phone, on the right on a computer. A native modal dialog, so the browser
 * keeps focus inside and closes it on Escape.
 */
export function Sheet({ title, onClose, children }: Props) {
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
        onClose();
      }}
      className="fixed inset-x-0 top-auto bottom-0 m-0 max-h-[90dvh] w-full max-w-none overflow-y-auto border-t-4 border-accent bg-night p-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-on-night backdrop:bg-night/60 md:inset-y-0 md:right-0 md:left-auto md:h-full md:max-h-none md:w-96 md:border-t-0 md:border-l-4"
    >
      <header className="mb-4 flex items-center justify-between gap-3">
        <h2 className="title text-3xl">{title}</h2>
        <button type="button" onClick={onClose} aria-label={t(texts.close)} className="grid size-11 cursor-pointer place-items-center text-on-night-muted hover:text-on-night">
          <X size={24} aria-hidden="true" />
        </button>
      </header>
      {children}
    </dialog>
  );
}
