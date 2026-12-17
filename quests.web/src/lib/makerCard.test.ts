import { beforeEach, describe, expect, it } from 'vitest';
import { countQuestDone, makerCardDone, showMakerCard } from './makerCard';

describe('the maker card', () => {
  beforeEach(() => localStorage.clear());

  it('waits until someone completed three quests on this device', () => {
    countQuestDone();
    countQuestDone();
    expect(showMakerCard()).toBe(false);
    countQuestDone();
    expect(showMakerCard()).toBe(true);
  });

  it('never comes back once closed or tapped', () => {
    for (let i = 0; i < 3; i++) countQuestDone();
    makerCardDone();
    countQuestDone();
    expect(showMakerCard()).toBe(false);
  });
});
