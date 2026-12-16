import { describe, expect, it } from 'vitest';
import { standings } from './leaderboard';

describe('standings', () => {
  it('ranks by points, and the same points share a place', () => {
    const ranked = standings([
      { name: 'Sam', points: 50 },
      { name: 'Alex', points: 25 },
      { name: 'Kim', points: 25 },
      { name: 'Jess', points: 0 },
    ]);
    expect(ranked.map((entry) => [entry.name, entry.place])).toEqual([
      ['Sam', 1],
      ['Alex', 2],
      ['Kim', 2],
      ['Jess', null],
    ]);
  });

  it('puts nobody first while nobody has earned anything', () => {
    expect(standings([{ name: 'Sam', points: 0 }, { name: 'Jess', points: 0 }]).map((entry) => entry.place)).toEqual([null, null]);
  });

  it('orders whatever order the list came in', () => {
    expect(standings([{ name: 'Jess', points: 0 }, { name: 'Sam', points: 10 }])[0].name).toBe('Sam');
  });
});
