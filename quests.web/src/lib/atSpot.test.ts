import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkSpot, distanceInMetres, distanceText, findMe, spotRing } from './atSpot';

// Onze Lieve Vrouweplein, Maastricht; a degree of latitude is about 111 km.
const spot = { latitude: 50.8487, longitude: 5.6939 };
const north = (metres: number) => ({ latitude: spot.latitude + metres / 111_195, longitude: spot.longitude });

describe('distanceInMetres', () => {
  it('measures along the earth', () => {
    expect(distanceInMetres(spot, north(1000))).toBeCloseTo(1000, -1);
    expect(distanceInMetres(spot, spot)).toBe(0);
  });
});

describe('checkSpot', () => {
  it('lets someone within 150 m tick it off', () => {
    expect(checkSpot({ ...north(140), accuracy: 10 }, spot)).toEqual({ kind: 'here' });
  });

  it('gives someone on the edge with a shaky fix the benefit of the doubt, up to 100 m', () => {
    expect(checkSpot({ ...north(240), accuracy: 120 }, spot)).toEqual({ kind: 'here' });
    expect(checkSpot({ ...north(260), accuracy: 60 }, spot).kind).not.toBe('here');
  });

  it('says how far someone clearly too far away still is', () => {
    const check = checkSpot({ ...north(1300), accuracy: 20 }, spot);
    expect(check.kind).toBe('far');
    expect(check.kind === 'far' && Math.round(check.distance)).toBeCloseTo(1300, -1);
  });

  it('asks for a better fix when the phone cannot tell either way', () => {
    expect(checkSpot({ ...north(500), accuracy: 600 }, spot)).toEqual({ kind: 'vague' });
  });

  it('still says too far when even a vague fix is far off', () => {
    expect(checkSpot({ ...north(5000), accuracy: 800 }, spot).kind).toBe('far');
  });
});

describe('distanceText', () => {
  it('counts tens of metres below a kilometre and one decimal above, in the reader’s way', () => {
    expect(distanceText(346, 'nl')).toBe('350 m');
    expect(distanceText(1312, 'nl')).toBe('1,3 km');
    expect(distanceText(1312, 'en')).toBe('1.3 km');
    expect(distanceText(23_456, 'en')).toBe('23 km');
  });
});

describe('spotRing', () => {
  it('draws a closed ring 150 m round the spot', () => {
    const ring = spotRing(spot).geometry.coordinates[0];
    expect(ring[0]).toEqual(ring[ring.length - 1]);
    for (const [longitude, latitude] of ring) expect(distanceInMetres(spot, { latitude, longitude })).toBeCloseTo(150, -1);
  });
});

describe('findMe', () => {
  afterEach(() => vi.unstubAllGlobals());

  function stubGeolocation(answer: (ok: PositionCallback, fail: PositionErrorCallback) => void) {
    vi.stubGlobal('navigator', { ...navigator, geolocation: { getCurrentPosition: vi.fn(answer) } });
  }

  it('asks for a fresh, precise fix', async () => {
    stubGeolocation((ok) => ok({ coords: { latitude: 1, longitude: 2, accuracy: 15 } } as GeolocationPosition));
    expect(await findMe()).toEqual({ latitude: 1, longitude: 2, accuracy: 15 });
    expect(vi.mocked(navigator.geolocation.getCurrentPosition).mock.calls[0][2]).toMatchObject({ enableHighAccuracy: true, maximumAge: 0 });
  });

  it('tells a refusal apart from a phone that does not know yet', async () => {
    stubGeolocation((_, fail) => fail({ code: 1 } as GeolocationPositionError));
    expect(await findMe()).toBe('denied');
    stubGeolocation((_, fail) => fail({ code: 3 } as GeolocationPositionError));
    expect(await findMe()).toBe('unknown');
  });

  it('counts a device without location as a refusal', async () => {
    vi.stubGlobal('navigator', {});
    expect(await findMe()).toBe('denied');
  });
});
