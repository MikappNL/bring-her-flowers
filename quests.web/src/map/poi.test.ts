import { describe, expect, it } from 'vitest';
import { mapThemes } from './palette';
import { isLandmark, poiIconExpression, poiImageId, poiKinds, poiKindOf, poiTiers } from './poi';
import { poiIcons } from './poiIcons';

describe('poi icons', () => {
  it('gives each theme its own icon names', () => {
    expect(poiImageId('food', mapThemes.city)).not.toBe(poiImageId('food', mapThemes.oldMap));
  });

  it('names an icon after the colours of its tile, which a theme may set apart from its streets', () => {
    const { north } = mapThemes;
    expect(poiImageId('food', north)).toBe(`poi-food-${north.iconInk.slice(1)}-${north.iconTile.slice(1)}`);
  });

  it('marks only the kinds of the first tier as landmarks', () => {
    expect(isLandmark('sight')).toBe(true);
    expect(isLandmark('worship')).toBe(true);
    expect(isLandmark('green')).toBe(true);
    expect(isLandmark('supermarket')).toBe(false);
    expect(isLandmark('peak')).toBe(false);
  });

  it('has an icon for every kind', () => {
    expect(Object.keys(poiIcons).sort()).toEqual(Object.keys(poiKinds).sort());
  });

  it.each([
    ['grocery', 'supermarket', 'supermarket'],
    ['shop', 'florist', 'florist'],
    ['clothing_store', 'clothes', 'clothes'],
    ['shop', 'shoes', 'clothes'],
    ['shop', 'chocolate', 'treats'],
    ['shop', 'confectionery', 'treats'],
    ['alcohol_shop', 'wine', 'liquor'],
    ['shop', 'jewelry', 'jewelry'],
    ['shop', 'watches', 'watches'],
    ['shop', 'perfumery', 'care'],
    ['shop', 'chemist', 'care'],
    ['pharmacy', 'pharmacy', 'pharmacy'],
    ['shop', 'erotic', 'adult'],
    ['restaurant', 'restaurant', 'food'],
    ['beer', 'pub', 'drink'],
    ['museum', 'museum', 'sight'],
    ['place_of_worship', 'christian', 'worship'],
    ['place_of_worship', 'muslim', 'worship'],
    ['park', 'park', 'green'],
  ] as const)('marks %s/%s as %s', (poiClass, subclass, kind) => {
    expect(poiKindOf(poiClass, subclass)).toBe(kind);
  });

  it('leaves out what does not help to meet', () => {
    expect(poiKindOf('bus', 'bus_stop')).toBeNull();
    expect(poiKindOf('shop', 'mobile_phone')).toBeNull();
  });

  it('shows landmarks first and shops only up close, so a busy centre stays calm', () => {
    const tierOf = (kind: string) => poiTiers.find((tier) => (tier.kinds as readonly string[]).includes(kind))!;
    expect(tierOf('sight').minzoom).toBeLessThan(tierOf('supermarket').minzoom);
    expect(tierOf('supermarket').minzoom).toBeLessThan(tierOf('clothes').minzoom);
    expect(poiTiers.flatMap((tier) => tier.kinds).sort()).toEqual(Object.keys(poiKinds).filter((k) => k !== 'peak').sort());
  });

  it('picks the icon by the same rules as poiKindOf', () => {
    const expression = JSON.stringify(poiIconExpression(mapThemes.city));
    expect(expression).toContain(poiImageId('worship', mapThemes.city));
    expect(expression).toContain(poiImageId('watches', mapThemes.city));
  });
});
