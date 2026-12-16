import { useEffect, useState, type ReactNode } from 'react';
import { LocaleContext, locales, preferredLocale, type Locale } from './locale';

// Kept on the device until there is an account to keep it on.
const storageKey = 'locale';

function initialLocale(): Locale {
  const stored = localStorage.getItem(storageKey);
  if (stored && (locales as readonly string[]).includes(stored)) return stored as Locale;
  return preferredLocale(navigator.languages);
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  function setLocale(next: Locale) {
    localStorage.setItem(storageKey, next);
    setLocaleState(next);
  }

  return <LocaleContext value={{ locale, setLocale }}>{children}</LocaleContext>;
}
