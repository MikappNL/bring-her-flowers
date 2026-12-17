import { afterEach, describe, expect, it } from 'vitest';
import { readHome, removeHome, saveHome } from './home';

const home = { latitude: 50.89, longitude: 6.02, address: 'Hoofdstraat 1, Landgraaf' };

describe('home on this device', () => {
  afterEach(() => localStorage.clear());

  it('keeps the home on the device, for that account only', () => {
    saveHome('mika', home);
    expect(readHome('mika')).toEqual(home);
    expect(readHome('sam')).toBeNull();
  });

  it('forgets it when taken away', () => {
    saveHome('mika', home);
    removeHome('mika');
    expect(readHome('mika')).toBeNull();
  });

  it('ignores what it cannot read, rather than show a home in the wrong place', () => {
    localStorage.setItem('home:mika', '{"latitude":"north"}');
    expect(readHome('mika')).toBeNull();
    localStorage.setItem('home:mika', 'not json');
    expect(readHome('mika')).toBeNull();
  });
});
