import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Map as MapLibreMap, Marker, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { useMapTheme } from '../hooks/useMapTheme';
import { questMapStyle } from './mapStyle';
import { drawPoiIcon } from './drawPoiIcon';
import { mapThemes } from './palette';
import { tappablePlaceLayers, tappedPlace, type TappedPlace } from './tappedPlace';
import { poiKinds, poiImageId, type PoiKind } from './poi';
import type { MapPalette } from './palette';

// MapLibre finds its worker next to its own file, which Vite's bundling moves; this points it at Vite's copy.
setWorkerUrl(workerUrl);

export type MapMarker = {
  id: string;
  lng: number;
  lat: number;
  content: ReactNode;
  /** A pin points with its tip (the default); a round marker sits on its place with its middle. */
  anchor?: 'bottom' | 'center';
};

type Props = {
  center: [lng: number, lat: number];
  zoom: number;
  markers: MapMarker[];
  label: string;
  /** Gives the map once it exists, for flying to a place or reading the centre. */
  onReady?: (map: MapLibreMap) => void;
  /** A tap on the map itself (not on a pin): a place with an icon, or else the spot. */
  onTap?: (place: TappedPlace) => void;
};

/**
 * The full-screen map. Markers are React content rendered into MapLibre's own marker elements, so a pin stays a real
 * button that the keyboard and screen readers reach.
 */
export function MapView({ center, zoom, markers, label, onReady, onTap }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<MapLibreMap | null>(null);
  const theme = useMapTheme();
  const shownTheme = useRef(theme);
  const tapRef = useRef(onTap);
  useEffect(() => {
    tapRef.current = onTap;
  });

  useEffect(() => {
    const created = new MapLibreMap({
      container: containerRef.current!,
      style: questMapStyle(mapThemes[theme]),
      center,
      zoom,
      // A flat map, like a game's: turning and tilting only make a pin harder to find.
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
      attributionControl: { compact: true },
    });
    created.touchZoomRotate.disableRotation();
    // Our icons are drawn on a canvas, so no sprite sheet is needed. They go in before the tiles are laid out: a
    // symbol laid out while its icon was missing stays without it.
    created.on('style.load', () => addPoiIcons(created, mapThemes[shownTheme.current]));
    created.on('click', (event) => {
      // A pin is our own element on top of the map; its tap is its own.
      if (event.originalEvent.target !== created.getCanvas()) return;
      const layers = tappablePlaceLayers.filter((id) => created.getLayer(id));
      tapRef.current?.(tappedPlace(created.queryRenderedFeatures(event.point, { layers }), event.lngLat));
    });
    for (const layer of tappablePlaceLayers) {
      created.on('mouseenter', layer, () => (created.getCanvas().style.cursor = 'pointer'));
      created.on('mouseleave', layer, () => (created.getCanvas().style.cursor = ''));
    }
    setMap(created);
    onReady?.(created);
    return () => created.remove();
    // The map is made once; a later centre is flown to, not rebuilt.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!map || shownTheme.current === theme) return;
    // Markers are our own elements on top, so only the painted map changes and every pin stays where it is.
    addPoiIcons(map, mapThemes[theme]);
    map.setStyle(questMapStyle(mapThemes[theme]));
    shownTheme.current = theme;
  }, [map, theme]);

  return (
    // MapLibre's own CSS makes its container `position: relative`, so the container fills a wrapper instead.
    <div role="region" aria-label={label} className="absolute inset-0">
      <div ref={containerRef} className="size-full">
        {map && markers.map((marker) => <MapMarkerPortal key={marker.id} map={map} marker={marker} />)}
      </div>
    </div>
  );
}

function MapMarkerPortal({ map, marker }: { map: MapLibreMap; marker: MapMarker }) {
  const [element] = useState(() => document.createElement('div'));
  const { lng, lat, anchor = 'bottom' } = marker;

  useEffect(() => {
    const instance = new Marker({ element, anchor }).setLngLat([lng, lat]).addTo(map);
    return () => {
      instance.remove();
    };
  }, [map, element, lng, lat, anchor]);

  return createPortal(marker.content, element);
}

function addPoiIcons(map: MapLibreMap, palette: MapPalette) {
  for (const kind of Object.keys(poiKinds) as PoiKind[]) {
    const id = poiImageId(kind, palette);
    if (!map.hasImage(id)) map.addImage(id, drawPoiIcon({ kind, ink: palette.streetLabel, halo: palette.street }), { pixelRatio: 2 });
  }
}
