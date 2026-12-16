import { describe, expect, it } from 'vitest';
import { validateStyleMin } from '@maplibre/maplibre-gl-style-spec';
import { questMapStyle } from './mapStyle';
import { mapPalette } from './palette';

describe('questMapStyle', () => {
  const style = questMapStyle();

  it('is a valid MapLibre style', () => {
    expect(validateStyleMin(style)).toEqual([]);
  });

  it('paints only colours from the palette', () => {
    const colours = new Set<string>(Object.values(mapPalette));
    const used = JSON.stringify(style.layers).match(/#[0-9a-f]{6}/gi) ?? [];
    expect(used.filter((colour) => !colours.has(colour))).toEqual([]);
  });

  it('credits OpenStreetMap, as its licence asks', () => {
    expect(JSON.stringify(style.sources)).toContain('OpenStreetMap');
  });
});
