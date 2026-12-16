import { describe, expect, it } from 'vitest';
import { startView } from './startView';

const amsterdam = { longitude: 4.89, latitude: 52.37 };
const quests = [
  { longitude: 5.0, latitude: 51.0 },
  { longitude: 6.0, latitude: 50.9 },
];

describe('startView', () => {
  it('waits while the device is still finding where someone is', () => {
    expect(startView({ location: 'finding', quests })).toBeNull();
  });

  it('opens where someone is once the device knows', () => {
    expect(startView({ location: amsterdam, quests })).toEqual({ kind: 'here', center: [4.89, 52.37] });
  });

  it('shows all quests at once when the location is refused or unknown', () => {
    expect(startView({ location: 'unknown', quests })).toEqual({
      kind: 'quests',
      corners: [
        [5.0, 50.9],
        [6.0, 51.0],
      ],
    });
  });

  it('leaves the map as it is without a location and without quests', () => {
    expect(startView({ location: 'unknown', quests: [] })).toEqual({ kind: 'stay' });
  });
});
