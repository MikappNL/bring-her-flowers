import { localized, useText } from '../../i18n/locale';
import { Button } from '../ui/Button';

const texts = {
  removed: localized({ en: 'Quest removed', nl: 'Quest weggehaald' }),
  undo: localized({ en: 'Undo', nl: 'Ongedaan maken' }),
  failed: localized({
    en: 'Removing did not work, so the quest is back. Check your connection and try again.',
    nl: 'Weghalen lukte niet, dus de quest staat er weer. Controleer je verbinding en probeer het opnieuw.',
  }),
  ok: localized({ en: 'OK', nl: 'Oké' }),
};

type Props = {
  failed: boolean;
  onUndo: () => void;
  onDismiss: () => void;
  onHold: () => void;
  onRelease: () => void;
};

/** The calm line after removing a quest: what happened and one way back. It appears without motion. */
export function RemovedBar({ failed, onUndo, onDismiss, onHold, onRelease }: Props) {
  const t = useText();
  return (
    <div
      role="status"
      className="flex items-center justify-between gap-3 border border-night-line bg-night py-1 pr-2 pl-4"
      onPointerEnter={onHold}
      onPointerLeave={onRelease}
      onFocus={onHold}
      onBlur={onRelease}
    >
      <p className="py-2">{failed ? t(texts.failed) : t(texts.removed)}</p>
      <Button variant="quiet" className="shrink-0 font-semibold text-on-night" onClick={failed ? onDismiss : onUndo}>
        {failed ? t(texts.ok) : t(texts.undo)}
      </Button>
    </div>
  );
}
