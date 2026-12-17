/** Where the route opens: the Android app's own choice of navigation app, Apple Maps, or Google Maps. */
export type RouteTarget = 'app' | 'apple' | 'web';

type Destination = { latitude: number; longitude: number; label: string };

/**
 * A link that starts directions to the pin. The coordinates lead, since an address line is only a help to find it.
 * In the app a geo: link goes to Android, which offers every navigation app on the phone (Google Maps, Waze, ...).
 */
export function routeLink({ latitude, longitude, label }: Destination, target: RouteTarget): string {
  const point = `${latitude},${longitude}`;
  if (target === 'app') {
    // Android reads the label between round brackets, so brackets inside the name would cut it short.
    const name = encodeURIComponent(label.replaceAll('(', '[').replaceAll(')', ']'));
    return `geo:${point}?q=${point}(${name})`;
  }
  if (target === 'apple') return `https://maps.apple.com/?daddr=${point}&q=${encodeURIComponent(label)}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${point}`;
}

/** An iPhone or iPad, where Apple Maps is always there. iPads ask for the desktop site and say they are a Mac. */
export function isAppleTouchDevice(userAgent: string, maxTouchPoints: number): boolean {
  return /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
}
