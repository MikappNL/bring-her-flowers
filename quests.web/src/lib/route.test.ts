import { describe, expect, it } from 'vitest';
import { isAppleTouchDevice, routeLink } from './route';

const florist = { latitude: 50.8913, longitude: 6.0201, label: 'Bloemist Hoensbroek, Markt 4' };

describe('routeLink', () => {
  it('lets the Android app ask the phone which navigation app to use, with the pin named', () => {
    expect(routeLink(florist, 'app')).toBe('geo:50.8913,6.0201?q=50.8913,6.0201(Bloemist%20Hoensbroek%2C%20Markt%204)');
  });

  it('keeps the brackets of the name from ending the label early', () => {
    expect(routeLink({ ...florist, label: 'Café (oud)' }, 'app')).toBe('geo:50.8913,6.0201?q=50.8913,6.0201(Caf%C3%A9%20%5Boud%5D)');
  });

  it('opens Apple Maps with directions on an iPhone or iPad', () => {
    expect(routeLink(florist, 'apple')).toBe('https://maps.apple.com/?daddr=50.8913,6.0201&q=Bloemist%20Hoensbroek%2C%20Markt%204');
  });

  it('opens Google Maps with directions everywhere else', () => {
    expect(routeLink(florist, 'web')).toBe('https://www.google.com/maps/dir/?api=1&destination=50.8913,6.0201');
  });
});

describe('isAppleTouchDevice', () => {
  it('knows an iPhone, and an iPad that says it is a Mac', () => {
    expect(isAppleTouchDevice('Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X)', 5)).toBe(true);
    expect(isAppleTouchDevice('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5)).toBe(true);
  });

  it('leaves a Mac with a mouse and Android phones to Google Maps', () => {
    expect(isAppleTouchDevice('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0)).toBe(false);
    expect(isAppleTouchDevice('Mozilla/5.0 (Linux; Android 15; Pixel 8)', 5)).toBe(false);
  });
});
