import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { setApiLanguage } from '../api/client';
import { LocaleContext, locales, preferredLocale, type Locale } from './locale';

// Kept on the device too, so the app opens in the right language before the account has loaded.
const storageKey = 'locale';

function initialLocale(): Locale {
  const stored = localStorage.getItem(storageKey);
  const locale = stored && (locales as readonly string[]).includes(stored) ? (stored as Locale) : preferredLocale(navigator.languages);
  // Set before the first request goes out, which children start before any effect of this provider runs.
  setApiLanguage(locale);
  return locale;
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    localStorage.setItem(storageKey, next);
    setApiLanguage(next);
    setLocaleState(next);
  }, []);

  return <LocaleContext value={{ locale, setLocale }}>{children}</LocaleContext>;
}
