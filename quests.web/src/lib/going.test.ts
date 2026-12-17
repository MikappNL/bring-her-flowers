import { describe, expect, it } from 'vitest';
import type { Person } from '../types/api';
import { goingLine, goingPeople, isEvent } from './going';

const person = (id: string, name: string): Person => ({ id, name, colour: 'Green', emoji: null });
const lisa = person('lisa', 'Lisa');
const noor = person('noor', 'Noor');
const daan = person('daan', 'Daan');
const jip = person('jip', 'Jip');
const ravi = person('ravi', 'Ravi');
const me = person('me', 'Mika');

describe('isEvent', () => {
  const event = { startsOn: '2026-12-19T18:30:00Z', everyoneCompletes: true, isPublic: false };

  it('is a quest with a start that everyone does on their own', () => {
    expect(isEvent(event)).toBe(true);
  });

  it('is not one without a start, for one person or behind a poster', () => {
    expect(isEvent({ ...event, startsOn: null })).toBe(false);
    expect(isEvent({ ...event, everyoneCompletes: false })).toBe(false);
    expect(isEvent({ ...event, isPublic: true })).toBe(false);
  });
});

describe('goingPeople', () => {
  it('puts the person looking first, the rest in the order they said it', () => {
    expect(goingPeople([lisa, me, noor], 'me').map((p) => p.id)).toEqual(['me', 'lisa', 'noor']);
    expect(goingPeople([lisa, noor], 'me').map((p) => p.id)).toEqual(['lisa', 'noor']);
  });
});

describe('goingLine', () => {
  it('names one, two or four people in full', () => {
    expect(goingLine([lisa], null, 'nl')).toBe('Lisa is erbij');
    expect(goingLine([lisa], null, 'en')).toBe('Lisa is in');
    expect(goingLine([lisa, noor], null, 'nl')).toBe('Lisa en Noor zijn erbij');
    expect(goingLine([lisa, noor, daan, jip], null, 'nl')).toBe('Lisa, Noor, Daan en Jip zijn erbij');
  });

  it('says jij for the person looking, first', () => {
    expect(goingLine([lisa, me], 'me', 'nl')).toBe('Jij en Lisa zijn erbij');
    expect(goingLine([me], 'me', 'nl')).toBe('Jij bent erbij');
    expect(goingLine([me], 'me', 'en')).toBe("You're in");
    expect(goingLine([lisa, me], 'me', 'en')).toBe('You and Lisa are in');
  });

  it('names three and counts the rest', () => {
    expect(goingLine([lisa, noor, me, daan, jip], 'me', 'nl')).toBe('Jij, Lisa, Noor en nog 2 zijn erbij');
    expect(goingLine([lisa, noor, daan, jip, ravi], null, 'en')).toBe('Lisa, Noor, Daan and 2 more are in');
  });

  it('tells the maker when nobody is in yet', () => {
    expect(goingLine([], null, 'nl')).toBe('Nog niemand erbij');
    expect(goingLine([], null, 'en')).toBe("Nobody's in yet");
  });
});
