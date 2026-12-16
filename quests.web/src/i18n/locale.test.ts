import { describe, expect, it } from 'vitest';
import { preferredLocale } from './locale';

describe('preferredLocale', () => {
  it.each([
    [['nl-NL', 'nl', 'en'], 'nl'],
    [['en-GB'], 'en'],
    [['de-DE', 'nl-BE'], 'nl'],
    [['fr-FR'], 'en'],
    [[], 'en'],
  ] as const)('%j gives %s', (languages, expected) => {
    expect(preferredLocale(languages)).toBe(expected);
  });
});
