import { createContext, useContext } from 'react';

/** English first: it is the app's first language and the fallback for every other one. */
export const locales = ['en', 'nl'] as const;
export type Locale = (typeof locales)[number];

/** A text in every language of the app; TypeScript refuses one that misses a language. */
export type Localized<T> = Record<Locale, T>;

export function localized<T>(texts: { en: T; nl: NoInfer<T> }): Localized<T> {
  return texts;
}

/** The first of the app's languages the browser asks for, or English. */
export function preferredLocale(languages: readonly string[]): Locale {
  for (const language of languages) {
    const base = language.toLowerCase().split('-')[0];
    if ((locales as readonly string[]).includes(base)) return base as Locale;
  }
  return 'en';
}

export const localeNames: Localized<string> = { en: 'English', nl: 'Nederlands' };

export type LocaleState = { locale: Locale; setLocale: (locale: Locale) => void };

export const LocaleContext = createContext<LocaleState>({ locale: 'en', setLocale: () => {} });

export function useLocale(): LocaleState {
  return useContext(LocaleContext);
}

/** Picks the text for the current language: `const t = useText(); t(texts.title)`. */
export function useText(): <T>(text: Localized<T>) => T {
  const { locale } = useLocale();
  return (text) => text[locale];
}
