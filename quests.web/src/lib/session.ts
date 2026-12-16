// The key that keeps this device signed in. A guest has no other way back in, so it lives in localStorage rather
// than only in memory. The Android app keeps it the same way, in its web view's own storage.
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
