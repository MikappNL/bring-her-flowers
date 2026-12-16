import { describe, expect, it } from 'vitest';
import { posterFileName, wrapLines } from './poster';

// Every letter is 10 wide, a space too, so lines are easy to count.
const measure = (text: string) => text.length * 10;

describe('wrapLines', () => {
  it('breaks between words to fit the width', () => {
    expect(wrapLines('Buy a McFlurry for someone here', measure, 120, 3)).toEqual(['Buy a', 'McFlurry for', 'someone here']);
  });

  it('keeps to the most lines and ends the last one with an ellipsis', () => {
    expect(wrapLines('one two three four five six seven eight', measure, 90, 2)).toEqual(['one two', 'three…']);
  });
});

describe('posterFileName', () => {
  it('names the file after the quest', () => {
    expect(posterFileName('Koop iets lekkers voor jezelf!')).toBe('questpin-koop-iets-lekkers-voor-jezelf.png');
    expect(posterFileName('???')).toBe('questpin-quest.png');
  });
});
