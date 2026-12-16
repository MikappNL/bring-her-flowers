import { ApiError } from '../../api/client';
import { localized, useText } from '../../i18n/locale';

const texts = {
  offline: localized({
    en: 'That did not work. Check your connection and try again.',
    nl: 'Dat lukte niet. Controleer je verbinding en probeer het opnieuw.',
  }),
};

/** The API's own message (already in the right language), or a general one when there was no answer. */
export function FormError({ error }: { error: unknown }) {
  const t = useText();
  if (!error) return null;
  const message = error instanceof ApiError && error.messages.length > 0 ? error.messages.join(' ') : t(texts.offline);
  return (
    <p role="alert" className="font-semibold text-accent">
      {message}
    </p>
  );
}
