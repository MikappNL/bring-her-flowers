/** Someone's own home. The address line is only for them, to recognise the place. */
export type Home = { latitude: number; longitude: number; address: string | null };

// A private home stays on the device and never goes to the API: that keeps the promise that we never receive where
// someone is. Per account, so another account on the same phone never sees it.
const key = (userId: string) => `home:${userId}`;
const changed = 'questpin-home';

export function readHome(userId: string): Home | null {
  return parseHome(localStorage.getItem(key(userId)));
}

export function saveHome(userId: string, home: Home): void {
  localStorage.setItem(key(userId), JSON.stringify(home));
  window.dispatchEvent(new Event(changed));
}

export function removeHome(userId: string): void {
  localStorage.removeItem(key(userId));
  window.dispatchEvent(new Event(changed));
}

export function parseHome(stored: string | null): Home | null {
  if (stored === null) return null;
  try {
    const value = JSON.parse(stored) as Partial<Home>;
    if (typeof value.latitude !== 'number' || typeof value.longitude !== 'number') return null;
    return { latitude: value.latitude, longitude: value.longitude, address: typeof value.address === 'string' ? value.address : null };
  } catch {
    return null;
  }
}

/** Calls back whenever the home changes, here or in another tab. */
export function subscribeHome(onChange: () => void) {
  window.addEventListener(changed, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(changed, onChange);
    window.removeEventListener('storage', onChange);
  };
}

/** The stored text, which React can compare cheaply between renders. */
export const storedHome = (userId: string) => localStorage.getItem(key(userId));
