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

  it('has room for the circle round a quest that is ticked off at the spot, under the names', () => {
    expect(style.sources.spot).toMatchObject({ type: 'geojson' });
    const ids = style.layers.map((layer) => layer.id);
    expect(ids.indexOf('spot-area')).toBeGreaterThan(ids.indexOf('building'));
    expect(ids.indexOf('spot-line')).toBeLessThan(ids.indexOf('street-name'));
  });

  it('has room for the circles of homes seen roughly, under the circle of an open quest', () => {
    expect(style.sources.homes).toMatchObject({ type: 'geojson' });
    const ids = style.layers.map((layer) => layer.id);
    expect(ids.indexOf('home-area')).toBeGreaterThan(ids.indexOf('building'));
    expect(ids.indexOf('home-line')).toBeLessThan(ids.indexOf('spot-area'));
  });

  it('credits OpenStreetMap, as its licence asks', () => {
    expect(JSON.stringify(style.sources)).toContain('OpenStreetMap');
  });
});
