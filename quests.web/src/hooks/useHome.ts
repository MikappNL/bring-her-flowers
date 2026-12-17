import { useSyncExternalStore } from 'react';
import { parseHome, storedHome, subscribeHome, type Home } from '../lib/home';

/** The home of this account on this device, kept up to date wherever it changes. */
export function useHome(userId: string | undefined): Home | null {
  const stored = useSyncExternalStore(subscribeHome, () => (userId ? storedHome(userId) : null));
  return parseHome(stored);
}
