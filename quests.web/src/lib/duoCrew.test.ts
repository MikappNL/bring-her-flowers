import { describe, expect, it } from 'vitest';
import { duoCrewName } from './duoCrew';

describe('duoCrewName', () => {
  it('names the crew after both people', () => {
    expect(duoCrewName('Mika', '  Sam ')).toBe('Mika & Sam');
  });

  it('fits the longest name a crew may have', () => {
    expect(duoCrewName('Alexandra-Charlotte', 'Maximiliaan Bernhard')).toBe('Alexandra-Charlotte & Maximili');
    expect(duoCrewName('Alexandra-Charlotte', 'Maximiliaan Bernhard').length).toBeLessThanOrEqual(30);
  });
});
