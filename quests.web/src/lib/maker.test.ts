import { describe, expect, it } from 'vitest';
import { makerUrl } from './maker';

describe('makerUrl', () => {
  it('leads Dutch players to the Dutch home page of Mikapp, tagged with where they came from', () => {
    expect(makerUrl('nl', 'profile')).toBe('https://mikapp.nl/?utm_source=questpin&utm_medium=app&utm_campaign=profile');
  });

  it('leads everyone else to the English home page', () => {
    expect(makerUrl('en', 'card')).toBe('https://mikapp.nl/en?utm_source=questpin&utm_medium=app&utm_campaign=card');
  });
});
