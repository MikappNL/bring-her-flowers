import { describe, expect, it } from 'vitest';
import { inviteCode, questLink, seenByLine } from './invite';

describe('inviteCode', () => {
  it('reads the code from a quest link', () => {
    expect(inviteCode('/q/AbC-12_xyz90')).toBe('AbC-12_xyz90');
    expect(inviteCode('/q/AbC-12_xyz90/')).toBe('AbC-12_xyz90');
  });

  it('ignores every other address', () => {
    expect(inviteCode('/')).toBeNull();
    expect(inviteCode('/q/')).toBeNull();
    expect(inviteCode('/q/with space')).toBeNull();
    expect(inviteCode('/other/AbC-12_xyz90')).toBeNull();
  });
});

describe('questLink', () => {
  it('builds the link from the site itself', () => {
    expect(questLink('AbC-12_xyz90', 'https://quests.example')).toBe('https://quests.example/q/AbC-12_xyz90');
  });
});

describe('seenByLine', () => {
  const person = (name: string) => ({ id: name, name, colour: 'Pink' as const, emoji: null });

  it('names who sees a quest in plain words', () => {
    expect(seenByLine([], 'en')).toBe('Only you, until you share it');
    expect(seenByLine([person('Sam')], 'en')).toBe('Sam sees this quest');
    expect(seenByLine([person('Sam'), person('Alex')], 'nl')).toBe('Sam en Alex zien deze quest');
    expect(seenByLine([person('Sam'), person('Alex'), person('Kim')], 'en')).toBe('Sam, Alex and Kim see this quest');
  });
});
