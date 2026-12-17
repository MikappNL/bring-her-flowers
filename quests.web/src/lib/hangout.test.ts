import { describe, expect, it } from 'vitest';
import { hangoutTier, nextHangoutTier } from './hangout';

describe('hangoutTier', () => {
  it.each([
    [1, 'Camp'],
    [2, 'Caravan'],
    [3, 'Caravan'],
    [4, 'Clubhouse'],
    [6, 'Clubhouse'],
    [7, 'Flat'],
    [11, 'Flat'],
    [12, 'Tower'],
    [19, 'Tower'],
    [20, 'Penthouse'],
    [50, 'Penthouse'],
  ])('a crew of %i has a %s', (members, tier) => {
    expect(hangoutTier(members).id).toBe(tier);
  });

  it('grows with every step', () => {
    const sizes = [1, 2, 4, 7, 12, 20].map((members) => hangoutTier(members).size);
    expect(sizes).toEqual([...sizes].sort((a, b) => a - b));
    expect(new Set(sizes).size).toBe(sizes.length);
  });

  it('says at how many people it grows next, until the top', () => {
    expect(nextHangoutTier(5)).toMatchObject({ id: 'Flat', from: 7 });
    expect(nextHangoutTier(20)).toBeNull();
  });
});
