import type { Locale } from '../i18n/locale';

/** Where in Questpin someone tapped through, so Mikapp's statistics can tell the profile and the card apart. */
export type MakerLinkFrom = 'profile' | 'card';

/** Mikapp's home page in the player's language; the tags carry no person, only where the tap came from. */
export function makerUrl(locale: Locale, from: MakerLinkFrom): string {
  const home = locale === 'nl' ? 'https://mikapp.nl/' : 'https://mikapp.nl/en';
  return `${home}?utm_source=questpin&utm_medium=app&utm_campaign=${from}`;
}
