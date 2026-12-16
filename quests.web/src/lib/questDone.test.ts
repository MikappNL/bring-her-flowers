import { describe, expect, it } from 'vitest';
import type { Person, Quest } from '../types/api';
import { doneByLine, isDone } from './questDone';

const person = (name: string): Person => ({ id: name, name, colour: 'Pink', emoji: null });

const quest = (changes: Partial<Quest>) => ({ completedBy: null, everyoneCompletes: false, completions: [], doneByMe: false, ...changes });

describe('isDone', () => {
  it('is done for all once someone did a quest for one', () => {
    expect(isDone(quest({ completedBy: person('Sam') }))).toBe(true);
    expect(isDone(quest({}))).toBe(false);
  });

  it('is done for each person on their own for a quest for everyone', () => {
    const doneBySam = quest({ everyoneCompletes: true, completions: [{ person: person('Sam'), completedOn: '' }] });
    expect(isDone(doneBySam)).toBe(false);
    expect(isDone({ ...doneBySam, doneByMe: true })).toBe(true);
  });
});

describe('doneByLine', () => {
  it('names the one who did it', () => {
    expect(doneByLine(quest({ completedBy: person('Sam') }), 'en')).toBe('Done by Sam');
  });

  it('names up to three of everyone who did it, then counts', () => {
    const done = (...names: string[]) => quest({ everyoneCompletes: true, completions: names.map((name) => ({ person: person(name), completedOn: '' })) });
    expect(doneByLine(done(), 'en')).toBeNull();
    expect(doneByLine(done('Sam', 'Alex'), 'en')).toBe('Done by Sam and Alex');
    expect(doneByLine(done('Sam', 'Alex', 'Bo', 'Cy', 'Di'), 'nl')).toBe('Gedaan door Sam, Alex, Bo en nog 2');
  });

  it('counts the strangers of a public quest without naming them', () => {
    const done = (count: number, ...names: string[]) =>
      quest({ everyoneCompletes: true, completionCount: count, completions: names.map((name) => ({ person: person(name), completedOn: '' })) });
    expect(doneByLine(done(3), 'en')).toBe('Done 3 times');
    expect(doneByLine(done(1), 'nl')).toBe('1 keer gedaan');
    expect(doneByLine(done(3, 'Sam'), 'nl')).toBe('Gedaan door Sam en nog 2');
    expect(doneByLine(done(2, 'Sam'), 'en')).toBe('Done by Sam and 1 more');
  });
});
