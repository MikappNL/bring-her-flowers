import { describe, expect, it } from 'vitest';
import { tappedPlace } from './tappedPlace';

const at = { lng: 5.69, lat: 50.85 };

describe('tappedPlace', () => {
  it('takes a tapped place with its own name and position', () => {
    const features = [{ layer: { id: 'poi-everyday' }, properties: { name: 'Starbucks' }, geometry: { type: 'Point', coordinates: [5.6912, 50.8511] } }];
    expect(tappedPlace(features, at)).toEqual({ name: 'Starbucks', longitude: 5.6912, latitude: 50.8511 });
  });

  it('takes the spot itself when no place was tapped', () => {
    expect(tappedPlace([{ layer: { id: 'street' }, properties: {}, geometry: { type: 'LineString', coordinates: [] } }], at)).toEqual({
      name: null,
      longitude: 5.69,
      latitude: 50.85,
    });
  });

  it('takes a peak like any other place', () => {
    const features = [{ layer: { id: 'peak' }, properties: { name: 'Vaalserberg' }, geometry: { type: 'Point', coordinates: [6.02, 50.75] } }];
    expect(tappedPlace(features, at)?.name).toBe('Vaalserberg');
  });
});
