import { localeNames, locales, localized, useLocale, useText, type Locale } from '../i18n/locale';

const texts = {
  language: localized({ en: 'Language', nl: 'Taal' }),
};

type Props = {
  onChange?: (locale: Locale) => void;
};

export function LanguageSwitch({ onChange }: Props) {
  const { locale, setLocale } = useLocale();
  const t = useText();

  return (
    <div role="group" aria-label={t(texts.language)} className="flex bg-night">
      {locales.map((option) => (
        <button
          key={option}
          type="button"
          lang={option}
          aria-pressed={option === locale}
          aria-label={localeNames[option]}
          onClick={() => {
            setLocale(option);
            onChange?.(option);
          }}
          className={`title min-h-11 min-w-11 cursor-pointer px-2 text-base ${option === locale ? 'bg-accent text-on-accent' : 'text-on-night-muted hover:text-on-night'}`}
        >
          {option}
        </button>
      ))}
    </div>
  );
}
