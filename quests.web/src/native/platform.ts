import { Capacitor } from '@capacitor/core';

/** True inside the Android app, false on the website. Use sparingly: website and app should behave alike. */
export function isApp(): boolean {
  return Capacitor.isNativePlatform();
}
