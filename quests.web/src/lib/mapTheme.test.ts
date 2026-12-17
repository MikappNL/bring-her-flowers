import { beforeEach, describe, expect, it, vi } from 'vitest';
import { followMapTheme, onMapThemeChange, saveMapTheme, storedMapTheme } from './mapTheme';

describe('mapTheme', () => {
  beforeEach(() => localStorage.clear());

  it('starts on the city map', () => {
    expect(storedMapTheme()).toBe('city');
  });

  it('keeps the chosen theme on the device', () => {
    saveMapTheme('oldMap');
    expect(storedMapTheme()).toBe('oldMap');
  });

  it('falls back to the city map for a theme that no longer exists', () => {
    localStorage.setItem('mapTheme', 'neon');
    expect(storedMapTheme()).toBe('city');
  });

  it('tells listeners about a change until they stop listening', () => {
    const listener = vi.fn();
    const stop = onMapThemeChange(listener);
    saveMapTheme('oldMap');
    stop();
    saveMapTheme('city');
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('dresses the buttons and cards in the chosen theme, now and after a change', () => {
    saveMapTheme('north');
    const root = document.createElement('div');
    const stop = followMapTheme(root);
    expect(root.dataset.theme).toBe('north');
    saveMapTheme('city');
    expect(root.dataset.theme).toBe('city');
    stop();
    saveMapTheme('oldMap');
    expect(root.dataset.theme).toBe('city');
  });
});
