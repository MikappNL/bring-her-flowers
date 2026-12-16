import { describe, expect, it } from 'vitest';
import { rankFor } from './ranks';

describe('rankFor', () => {
  it('starts everyone as a rookie with the next rank in sight', () => {
    const rank = rankFor(0);
    expect(rank.name.en).toBe('Rookie');
    expect(rank.next?.name.en).toBe('Runner');
    expect(rank.toNext).toBe(100);
    expect(rank.progress).toBe(0);
  });

  it('moves up at each threshold and shows how far the next one is', () => {
    expect(rankFor(99).name.en).toBe('Rookie');
    expect(rankFor(100).name.en).toBe('Runner');
    const fixer = rankFor(750);
    expect(fixer.name.nl).toBe('Klusser');
    expect(fixer.toNext).toBe(750);
    expect(fixer.progress).toBeCloseTo(0.25);
  });

  it('has nothing above a legend', () => {
    const legend = rankFor(5000);
    expect(legend.name.en).toBe('Legend');
    expect(legend.next).toBeNull();
    expect(legend.progress).toBe(1);
  });
});
