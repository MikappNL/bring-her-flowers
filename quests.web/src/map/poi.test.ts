import { describe, expect, it } from 'vitest';
import { mapThemes } from './palette';
import { poiIconExpression, poiImageId, poiKinds } from './poi';
import { poiIcons } from './poiIcons';

describe('poi icons', () => {
  it('gives each theme its own icon names', () => {
    expect(poiImageId('food', mapThemes.city)).not.toBe(poiImageId('food', mapThemes.oldMap));
  });

  it.each([
    ['supermarket', 'supermarket'],
    ['florist', 'florist'],
    ['jewelry', 'luxury'],
    ['erotic', 'adult'],
    ['place_of_worship', 'worship'],
  ] as const)('shows a %s with the %s icon', (subclass, kind) => {
    const expression = poiIconExpression(mapThemes.city);
    const at = expression.findIndex((part) => Array.isArray(part) && (part as string[]).includes(subclass));
    expect(expression[at + 1]).toBe(poiImageId(kind, mapThemes.city));
  });

  it('has an icon for every kind', () => {
    expect(Object.keys(poiIcons).sort()).toEqual(Object.keys(poiKinds).sort());
  });
});
