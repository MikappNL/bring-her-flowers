import { useSyncExternalStore } from 'react';
import { onMapThemeChange, storedMapTheme } from '../lib/mapTheme';

export function useMapTheme() {
  return useSyncExternalStore(onMapThemeChange, storedMapTheme);
}
