import { localeNames, locales, localized, useLocale, useText } from '../i18n/locale';
import { appName } from '../lib/app';

const texts = {
  language: localized({ en: 'Language', nl: 'Taal' }),
};

export function TopBar() {
  const { locale, setLocale } = useLocale();
  const t = useText();

  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-3 p-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
      <h1 className="title pointer-events-auto bg-night px-3 py-1.5 text-xl">{appName}</h1>
      <div role="group" aria-label={t(texts.language)} className="pointer-events-auto flex bg-night">
        {locales.map((option) => (
          <button
            key={option}
            type="button"
            lang={option}
            aria-pressed={option === locale}
            aria-label={localeNames[option]}
            onClick={() => setLocale(option)}
            className={`title min-h-11 min-w-11 px-2 text-base ${option === locale ? 'bg-accent text-on-accent' : 'text-on-night-muted hover:text-on-night'}`}
          >
            {option}
          </button>
        ))}
      </div>
    </header>
  );
}
