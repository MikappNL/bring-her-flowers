import { mapThemes, type MapTheme } from '../map/palette';

// The theme is a matter of taste per screen, like a phone's dark mode, so it stays on the device.
const storageKey = 'mapTheme';
const listeners = new Set<() => void>();

export function storedMapTheme(): MapTheme {
  const stored = localStorage.getItem(storageKey);
  return stored && stored in mapThemes ? (stored as MapTheme) : 'city';
}

export function saveMapTheme(theme: MapTheme): void {
  localStorage.setItem(storageKey, theme);
  listeners.forEach((listener) => listener());
}

/** For `useSyncExternalStore`: the map and the switch in the profile follow the same choice. */
export function onMapThemeChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Puts the theme on the page (`data-theme`), so the buttons and cards dress to match the map: the North theme has its
 * own colours and thin frames in index.css. Returns how to stop following.
 */
export function followMapTheme(root: HTMLElement): () => void {
  const apply = () => (root.dataset.theme = storedMapTheme());
  apply();
  return onMapThemeChange(apply);
}
