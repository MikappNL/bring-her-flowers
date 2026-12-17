import { describe, expect, it } from 'vitest';
import { startView } from './startView';

const amsterdam = { longitude: 4.89, latitude: 52.37 };
const quests = [
  { longitude: 5.0, latitude: 51.0 },
  { longitude: 6.0, latitude: 50.9 },
];

describe('startView', () => {
  it('waits while the device is still finding where someone is', () => {
    expect(startView({ location: 'finding', lastPlace: null, quests })).toBeNull();
  });

  it('opens on the last place this device knew while it finds the new one', () => {
    expect(startView({ location: 'finding', lastPlace: { longitude: 6.02, latitude: 50.89 }, quests })).toEqual({
      kind: 'here',
      center: [6.02, 50.89],
    });
  });

  it('prefers where someone is now over the last place', () => {
    expect(startView({ location: amsterdam, lastPlace: { longitude: 6.02, latitude: 50.89 }, quests })).toEqual({
      kind: 'here',
      center: [4.89, 52.37],
    });
  });

  it('opens where someone is once the device knows', () => {
    expect(startView({ location: amsterdam, lastPlace: null, quests })).toEqual({ kind: 'here', center: [4.89, 52.37] });
  });

  it('shows all quests at once when the location is refused or unknown', () => {
    expect(startView({ location: 'unknown', lastPlace: null, quests })).toEqual({
      kind: 'quests',
      corners: [
        [5.0, 50.9],
        [6.0, 51.0],
      ],
    });
  });

  it('leaves the map as it is without a location and without quests', () => {
    expect(startView({ location: 'unknown', lastPlace: null, quests: [] })).toEqual({ kind: 'stay' });
  });
});
