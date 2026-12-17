import { describe, expect, it } from 'vitest';
import { homeTiles, peopleWhoSee } from './homes';

const person = (id: string, name: string) => ({ id, name, colour: 'Teal' as const, emoji: null });
const member = (id: string, name: string) => ({ ...person(id, name), points: 0, isCaptain: false });

describe('peopleWhoSee', () => {
  it('counts each person once, friends and crews together, never yourself', () => {
    const crews = [
      { id: 'family', members: [member('me', 'Mika'), member('sam', 'Sam'), member('eva', 'Eva')] },
      { id: 'work', members: [member('me', 'Mika'), member('tom', 'Tom')] },
    ];
    const shares = [
      { friendId: 'sam', crewId: null, exact: true },
      { friendId: null, crewId: 'family', exact: false },
    ];
    expect(peopleWhoSee(shares, crews, 'me')).toBe(2);
    expect(peopleWhoSee([], crews, 'me')).toBe(0);
  });
});

describe('homeTiles', () => {
  const sam = { owner: person('sam', 'Sam'), exact: true, latitude: 50.89, longitude: 6.02, radiusMetres: null };

  it('puts two homes on the very same spot on one tile, so neither hides the other', () => {
    const own = { owner: person('me', 'Mika'), latitude: 50.89005, longitude: 6.02005 };
    const tiles = homeTiles(own, [sam]);
    expect(tiles).toHaveLength(1);
    expect(tiles[0].owners.map((owner) => owner.name)).toEqual(['Mika', 'Sam']);
    expect(tiles[0].own).toBe(true);
  });

  it('keeps homes a street apart on tiles of their own', () => {
    const own = { owner: person('me', 'Mika'), latitude: 50.8905, longitude: 6.02 };
    expect(homeTiles(own, [sam])).toHaveLength(2);
  });

  it('never joins a rough circle to a home, which would give the circle away', () => {
    const eva = { owner: person('eva', 'Eva'), exact: false, latitude: 50.89, longitude: 6.02, radiusMetres: 400 };
    const tiles = homeTiles(null, [sam, eva]);
    expect(tiles).toHaveLength(1);
    expect(tiles[0].owners.map((owner) => owner.name)).toEqual(['Sam']);
  });
});
