// The key that keeps this device signed in. A guest has no other way back in, so it lives in localStorage rather
// than only in memory; the app on a phone will keep it in the phone's secure storage instead.
const storageKey = 'session';

export function sessionKey(): string | null {
  return localStorage.getItem(storageKey);
}

export function saveSessionKey(key: string): void {
  localStorage.setItem(storageKey, key);
}

export function clearSessionKey(): void {
  localStorage.removeItem(storageKey);
}
