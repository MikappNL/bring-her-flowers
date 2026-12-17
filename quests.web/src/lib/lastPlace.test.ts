import { afterEach, describe, expect, it } from 'vitest';
import { forgetLastPlace, readLastPlace, saveLastPlace } from './lastPlace';

describe('last place on this device', () => {
  afterEach(() => localStorage.clear());

  it('has none before the device ever found where someone is', () => {
    expect(readLastPlace()).toBeNull();
  });

  it('keeps the place only roughly, about 100 m, which is enough to open the map there', () => {
    saveLastPlace({ longitude: 6.023456, latitude: 50.891234 });
    expect(readLastPlace()).toEqual({ longitude: 6.023, latitude: 50.891 });
  });

  it('forgets it, for signing out and deleting the account', () => {
    saveLastPlace({ longitude: 6.02, latitude: 50.89 });
    forgetLastPlace();
    expect(readLastPlace()).toBeNull();
  });

  it('ignores what it cannot read, rather than open the map in the wrong place', () => {
    localStorage.setItem('last-place', '{"latitude":"north"}');
    expect(readLastPlace()).toBeNull();
    localStorage.setItem('last-place', 'not json');
    expect(readLastPlace()).toBeNull();
  });
});
