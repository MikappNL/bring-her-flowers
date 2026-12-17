import { useCallback, useEffect, useState } from 'react';
import type { Location } from '../map/startView';
import { saveLastPlace } from '../lib/lastPlace';

// Long enough for a phone to get a first fix indoors; after that the map opens on the quests instead.
const options: PositionOptions = { timeout: 10_000, maximumAge: 5 * 60_000 };

/**
 * Where the device is, asked once someone plays (so the browser's question never comes before their name). It
 * stays on the device: nothing here goes to the API, and the last place found is kept there for the next start.
 */
export function useMyLocation(enabled: boolean) {
  const [location, setLocation] = useState<Location>(() => ('geolocation' in navigator ? 'finding' : 'unknown'));

  const find = useCallback(
    (onFound?: (place: { longitude: number; latitude: number }) => void) => {
      if (!('geolocation' in navigator)) return;
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          const place = { longitude: coords.longitude, latitude: coords.latitude };
          setLocation(place);
          saveLastPlace(place);
          onFound?.(place);
        },
        () => setLocation((current) => (current === 'finding' ? 'unknown' : current)),
        options,
      );
    },
    [],
  );

  useEffect(() => {
    if (enabled) find();
  }, [enabled, find]);

  return { location, find };
}
