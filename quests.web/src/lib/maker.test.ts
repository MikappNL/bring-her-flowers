import { describe, expect, it } from 'vitest';
import { makerUrl, supportUrl } from './maker';

describe('makerUrl', () => {
  it('leads Dutch players to the Dutch home page of Mikapp, tagged with where they came from', () => {
    expect(makerUrl('nl', 'profile')).toBe('https://mikapp.nl/?utm_source=questpin&utm_medium=app&utm_campaign=profile');
  });

  it('leads everyone else to the English home page', () => {
    expect(makerUrl('en', 'card')).toBe('https://mikapp.nl/en?utm_source=questpin&utm_medium=app&utm_campaign=card');
  });
});

describe('supportUrl', () => {
  it('fills in a coffee of 3 euros and says it came from Questpin, in the player\'s language', () => {
    expect(supportUrl('nl')).toBe('https://bunq.me/Mikapp/3/Koffie%20voor%20Questpin');
    expect(supportUrl('en')).toBe('https://bunq.me/Mikapp/3/Coffee%20for%20Questpin');
  });
});
