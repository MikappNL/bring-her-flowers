import { useEffect, useState } from 'react';
import type { Map as MapLibreMap } from 'maplibre-gl';
import { MapPin, Search } from 'lucide-react';
import { placeAt, searchPlaces, type Place } from '../../api/places';
import { placeAddress } from '../../lib/placeAddress';
import type { TappedPlace } from '../../map/tappedPlace';
import { localized, useText } from '../../i18n/locale';
import { Button } from '../ui/Button';

const texts = {
  search: localized({ en: 'Search an address or place', nl: 'Zoek een adres of plek' }),
  lead: localized({
    en: 'Move the map or tap a spot until the pin is on it, or search above.',
    nl: 'Schuif de kaart of tik op een plek tot de pin erop staat, of zoek hierboven.',
  }),
  here: localized({ en: 'Put it here', nl: 'Zet hem hier' }),
  cancel: localized({ en: 'Cancel', nl: 'Annuleren' }),
};

type Props = {
  map: MapLibreMap;
  /** A spot or place tapped on the map, which the pin moves to. */
  at?: TappedPlace;
  onPick: (place: { latitude: number; longitude: number; address: string | null }) => void;
  onCancel: () => void;
};

/** Choosing the place of a new quest: the map moves under a fixed pin in the middle of the screen. */
export function PlacePicker({ map, at, onPick, onCancel }: Props) {
  const t = useText();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Place[]>([]);
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    if (query.trim().length < 3) return;
    // Wait for a pause in typing: the address search behind our API is free for fair use only.
    const timer = setTimeout(async () => {
      const center = map.getCenter();
      setResults(await searchPlaces(query, { latitude: center.lat, longitude: center.lng }).catch(() => []));
    }, 400);
    return () => clearTimeout(timer);
  }, [query, map]);

  useEffect(() => {
    if (at) map.easeTo({ center: [at.longitude, at.latitude], zoom: Math.max(map.getZoom(), 17) });
  }, [at, map]);

  function goTo(place: Place) {
    map.jumpTo({ center: [place.longitude, place.latitude], zoom: Math.max(map.getZoom(), 16) });
    setQuery(place.label);
    setResults([]);
  }

  async function pick() {
    setPicking(true);
    const center = map.getCenter();
    // A tapped place keeps its name as long as the pin still stands on it.
    const name = at?.name && onSpot(map, at) ? at.name : null;
    // Without an address the quest still has its pin; the maker can type one.
    const place = await placeAt(center.lat, center.lng).catch(() => null);
    onPick({ latitude: center.lat, longitude: center.lng, address: placeAddress(name, place?.label ?? null) });
  }

  return (
    <>
      <div className="absolute inset-x-0 top-0 z-20 p-3 pt-[max(0.75rem,env(safe-area-inset-top))] md:left-3 md:max-w-sm md:p-0 md:pt-3">
        <div className="relative">
          <Search size={20} aria-hidden="true" className="pointer-events-none absolute top-3.5 left-3 text-on-night-muted" />
          <input
            type="search"
            aria-label={t(texts.search)}
            placeholder={t(texts.search)}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              if (event.target.value.trim().length < 3) setResults([]);
            }}
            className="min-h-12 w-full border-t-4 border-accent bg-night pr-3 pl-10 text-base text-on-night placeholder:text-on-night-muted"
          />
          {results.length > 0 && (
            <ul className="bg-night shadow-[0_8px_24px_rgb(0_0_0/0.35)]">
              {results.map((place) => (
                <li key={`${place.latitude},${place.longitude}`}>
                  <button type="button" onClick={() => goTo(place)} className="w-full cursor-pointer border-t border-night-line px-3 py-3 text-left hover:bg-night-raised">
                    {place.label}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div aria-hidden="true" className="pointer-events-none absolute top-1/2 left-1/2 z-10 -translate-x-1/2 -translate-y-full text-accent drop-shadow-[0_2px_4px_rgb(0_0_0/0.5)]">
        <MapPin size={48} strokeWidth={2.5} fill="var(--night)" />
      </div>

      <div className="absolute inset-x-0 bottom-0 z-10 flex justify-center p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:justify-start">
        <div className="w-full max-w-sm border-t-4 border-accent bg-night p-4 shadow-[0_8px_24px_rgb(0_0_0/0.35)]">
          <p>{t(texts.lead)}</p>
          <Button className="mt-3 w-full" onClick={pick} disabled={picking}>
            {t(texts.here)}
          </Button>
          <Button variant="quiet" className="mt-1 w-full" onClick={onCancel}>
            {t(texts.cancel)}
          </Button>
        </div>
      </div>
    </>
  );
}

function onSpot(map: MapLibreMap, place: TappedPlace) {
  const centre = map.project(map.getCenter());
  const spot = map.project([place.longitude, place.latitude]);
  return Math.hypot(centre.x - spot.x, centre.y - spot.y) < 4;
}
