import { describe, expect, it } from 'vitest';
import { crewLink, friendLink, inviteLink, linkOrigin, questLink, seenByLine } from './invite';

describe('inviteLink', () => {
  it('reads the code from a quest link', () => {
    expect(inviteLink('/q/AbC-12_xyz90')).toEqual({ kind: 'quest', code: 'AbC-12_xyz90' });
    expect(inviteLink('/q/AbC-12_xyz90/')).toEqual({ kind: 'quest', code: 'AbC-12_xyz90' });
  });

  it('reads the code from a crew link', () => {
    expect(inviteLink('/c/AbC-12_xyz90')).toEqual({ kind: 'crew', code: 'AbC-12_xyz90' });
  });

  it('reads the code from a friend link', () => {
    expect(inviteLink('/f/AbC-12_xyz90')).toEqual({ kind: 'friend', code: 'AbC-12_xyz90' });
  });

  it('ignores every other address', () => {
    expect(inviteLink('/')).toBeNull();
    expect(inviteLink('/q/')).toBeNull();
    expect(inviteLink('/q/with space')).toBeNull();
    expect(inviteLink('/other/AbC-12_xyz90')).toBeNull();
  });
});

describe('links', () => {
  it('builds them from the site itself', () => {
    expect(questLink('AbC-12_xyz90', 'https://quests.example')).toBe('https://quests.example/q/AbC-12_xyz90');
    expect(crewLink('AbC-12_xyz90', 'https://quests.example')).toBe('https://quests.example/c/AbC-12_xyz90');
    expect(friendLink('AbC-12_xyz90', 'https://quests.example')).toBe('https://quests.example/f/AbC-12_xyz90');
  });
});

describe('seenByLine', () => {
  const person = (name: string) => ({ id: name, name, colour: 'Pink' as const, emoji: null });

  it('names who sees a quest in plain words', () => {
    expect(seenByLine([], null, 'en')).toBe('Only you, until you share it');
    expect(seenByLine([person('Sam')], null, 'en')).toBe('Sam sees this quest');
    expect(seenByLine([person('Sam'), person('Alex')], null, 'nl')).toBe('Sam en Alex zien deze quest');
    expect(seenByLine([person('Sam'), person('Alex'), person('Kim')], null, 'en')).toBe('Sam, Alex and Kim see this quest');
  });

  it('names the crew when the whole crew sees it', () => {
    expect(seenByLine([], 'Family', 'en')).toBe('Everyone in Family sees this quest');
    expect(seenByLine([], 'Familie', 'nl')).toBe('Iedereen in Familie ziet deze quest');
  });
});

describe('linkOrigin', () => {
  it('uses the page itself on the website, so links from a test site stay there', () => {
    expect(linkOrigin(false, 'http://localhost:5173')).toBe('http://localhost:5173');
  });

  it('uses the website in the app, whose own pages live on https://localhost', () => {
    expect(linkOrigin(true, 'https://localhost')).toBe('https://www.questpin.nl');
  });
});
