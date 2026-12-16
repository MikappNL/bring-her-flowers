import { describe, expect, it } from 'vitest';
import { shownCrewId, inShownCrew } from './crewFilter';

const crews = [{ id: 'family' }, { id: 'work' }];

describe('shownCrewId', () => {
  it('keeps the crew someone picked while they are in it', () => {
    expect(shownCrewId('work', crews)).toBe('work');
  });

  it('shows all crews when nothing is picked, the crew is gone, or there is only one', () => {
    expect(shownCrewId(null, crews)).toBeNull();
    expect(shownCrewId('left', crews)).toBeNull();
    expect(shownCrewId('family', [{ id: 'family' }])).toBeNull();
  });
});

describe('inShownCrew', () => {
  it('keeps the quests of the shown crew, or all of them', () => {
    const quests = [{ crewId: 'family' }, { crewId: 'work' }];
    expect(inShownCrew(quests, 'work')).toEqual([{ crewId: 'work' }]);
    expect(inShownCrew(quests, null)).toEqual(quests);
  });

  it('always keeps a quest someone scanned from a crew they are not in', () => {
    const scanned = { crewId: 'café', isPublic: true };
    expect(inShownCrew([scanned, { crewId: 'family' }], 'work', crews)).toEqual([scanned]);
  });
});
