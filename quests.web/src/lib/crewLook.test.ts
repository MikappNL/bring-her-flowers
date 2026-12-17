import { describe, expect, it } from 'vitest';
import { crewLooks } from './crewLook';

const crew = (id: string, colour: 'Teal' | 'Yellow', emblem: 'Star' | 'Flame') => ({ id, colour, emblem });

describe('crewLooks', () => {
  it('marks every quest with its crew once someone is in two crews or more', () => {
    const looks = crewLooks([crew('family', 'Teal', 'Star'), crew('work', 'Yellow', 'Flame')]);
    expect(looks.get('work')).toEqual({ colour: 'Yellow', emblem: 'Flame' });
  });

  it('marks nothing with one crew, where there is nothing to tell apart', () => {
    expect(crewLooks([crew('family', 'Teal', 'Star')]).size).toBe(0);
  });
});
