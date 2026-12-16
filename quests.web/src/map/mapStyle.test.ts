import { describe, expect, it } from 'vitest';
import { validateStyleMin } from '@maplibre/maplibre-gl-style-spec';
import { questMapStyle } from './mapStyle';
import { mapThemes } from './palette';

describe.each(Object.entries(mapThemes))('questMapStyle with the %s theme', (_, palette) => {
  const style = questMapStyle(palette);

  it('is a valid MapLibre style', () => {
    expect(validateStyleMin(style)).toEqual([]);
  });

  it('paints only colours from its palette', () => {
    const colours = new Set<string>(Object.values(palette));
    const used = JSON.stringify(style.layers).match(/#[0-9a-f]{6}/gi) ?? [];
    expect(used.filter((colour) => !colours.has(colour))).toEqual([]);
  });

  it('credits OpenStreetMap, as its licence asks', () => {
    expect(JSON.stringify(style.sources)).toContain('OpenStreetMap');
  });
});
