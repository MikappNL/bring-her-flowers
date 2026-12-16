import { describe, expect, it } from 'vitest';
import { placeAddress } from './placeAddress';

describe('placeAddress', () => {
  it('puts a tapped place before its street', () => {
    expect(placeAddress('Starbucks', 'Grote Staat 2, 6211CV Maastricht')).toBe('Starbucks, Grote Staat 2, 6211CV Maastricht');
  });

  it('does not name the place twice', () => {
    expect(placeAddress('Starbucks', 'Starbucks, Maastricht')).toBe('Starbucks, Maastricht');
  });

  it('gives what it has', () => {
    expect(placeAddress('Starbucks', null)).toBe('Starbucks');
    expect(placeAddress(null, 'Grote Staat 2, Maastricht')).toBe('Grote Staat 2, Maastricht');
    expect(placeAddress(null, null)).toBeNull();
  });
});
