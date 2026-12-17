import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Map as MapLibreMap, Marker, setWorkerUrl, type GeoJSONSource } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { useMapTheme } from '../hooks/useMapTheme';
import { questMapStyle } from './mapStyle';
import { drawPoiIcon } from './drawPoiIcon';
import { mapThemes } from './palette';
import { tappablePlaceLayers, tappedPlace, type TappedPlace } from './tappedPlace';
import { poiKinds, poiImageId, type PoiKind } from './poi';
import { fanOut, type FanLayout } from './fan';
import { MapPile } from './MapPile';
import { ring, spotRing, type Place } from '../lib/atSpot';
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
  /** Stays on its spot when markers cover each other (where you are); the others fan out around it. */
  fixed?: boolean;
  /** How tall a pin stands above its place, in pixels, so pins that cover each other with their bodies fan out too. */
  height?: number;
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
  /** An open quest that is ticked off at the spot: the map draws the circle round it. */
  spot?: Place | null;
  /** Homes seen roughly: the map draws each as a faint circle. */
  areas?: (Place & { radius: number })[];
};

/**
 * The full-screen map. Markers are React content rendered into MapLibre's own marker elements, so a pin stays a real
 * button that the keyboard and screen readers reach.
 */
export function MapView({ center, zoom, markers, label, onReady, onTap, spot, areas = [] }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<MapLibreMap | null>(null);
  // Markers that cover each other only change at a new zoom: panning moves them all alike.
  const [, setZoomedTo] = useState(0);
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
    created.on('zoomend', () => setZoomedTo(created.getZoom()));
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

  const spotLatitude = spot?.latitude;
  const spotLongitude = spot?.longitude;
  useEffect(() => {
    if (!map) return;
    const ring = spotLatitude === undefined || spotLongitude === undefined ? null : spotRing({ latitude: spotLatitude, longitude: spotLongitude });
    const draw = () => (map.getSource('spot') as GeoJSONSource | undefined)?.setData(ring ?? { type: 'FeatureCollection', features: [] });
    draw();
    // A new theme brings a new style with an empty circle.
    map.on('style.load', draw);
    return () => {
      map.off('style.load', draw);
    };
  }, [map, spotLatitude, spotLongitude]);

  // Compared as text, so a new array with the same circles (every render) does not redraw them.
  const areasKey = JSON.stringify(areas);
  useEffect(() => {
    if (!map) return;
    const shapes = (JSON.parse(areasKey) as NonNullable<Props['areas']>).map((area) => ring(area, area.radius));
    const draw = () => (map.getSource('homes') as GeoJSONSource | undefined)?.setData({ type: 'FeatureCollection', features: shapes });
    draw();
    map.on('style.load', draw);
    return () => {
      map.off('style.load', draw);
    };
  }, [map, areasKey]);

  return (
    // MapLibre's own CSS makes its container `position: relative`, so the container fills a wrapper instead.
    <div role="region" aria-label={label} className="absolute inset-0">
      <div ref={containerRef} className="size-full">
        {map && <FannedMarkers map={map} markers={markers} />}
      </div>
    </div>
  );
}

/** The markers, with those that cover each other spread out as a fan, or put on a pile while they are many. */
function FannedMarkers({ map, markers }: { map: MapLibreMap; markers: MapMarker[] }) {
  const layout: FanLayout = fanOut(
    markers.map((marker) => {
      const { x, y } = map.project([marker.lng, marker.lat]);
      const lift = marker.anchor === 'center' ? 0 : (marker.height ?? 56) / 2;
      return { id: marker.id, x, y, lift, fixed: marker.fixed };
    }),
    map.getZoom() < map.getMaxZoom(),
  );
  const onPile = new Set(layout.piles.flatMap((pile) => pile.ids));
  const byId = new Map(markers.map((marker) => [marker.id, marker]));

  return (
    <>
      {markers
        .filter((marker) => !onPile.has(marker.id))
        .map((marker) => (
          <MapMarkerPortal
            key={marker.id}
            map={map}
            marker={marker}
            offset={layout.offsets.get(marker.id)}
            turn={layout.turns.get(marker.id)}
          />
        ))}
      {layout.piles.map(({ ids }) => {
        const piled = ids.map((id) => byId.get(id)!);
        const lng = piled.reduce((sum, marker) => sum + marker.lng, 0) / piled.length;
        const lat = piled.reduce((sum, marker) => sum + marker.lat, 0) / piled.length;
        const pile: MapMarker = {
          id: `pile-${ids[0]}`,
          lng,
          lat,
          anchor: 'center',
          content: (
            <MapPile
              count={ids.length}
              onOpen={() => {
                const lngs = piled.map((marker) => marker.lng);
                const lats = piled.map((marker) => marker.lat);
                // As close as it takes to tell them apart; on one spot that is the closest zoom, where they fan out.
                map.fitBounds(
                  [
                    [Math.min(...lngs), Math.min(...lats)],
                    [Math.max(...lngs), Math.max(...lats)],
                  ],
                  { padding: 96, maxZoom: map.getMaxZoom() },
                );
              }}
            />
          ),
        };
        return <MapMarkerPortal key={pile.id} map={map} marker={pile} />;
      })}
    </>
  );
}

type PortalProps = { map: MapLibreMap; marker: MapMarker; offset?: [number, number]; turn?: number };

function MapMarkerPortal({ map, marker, offset, turn }: PortalProps) {
  const [element] = useState(() => document.createElement('div'));
  const instance = useRef<Marker | null>(null);
  const { lng, lat, anchor = 'bottom', fixed = false } = marker;
  const [dx, dy] = offset ?? [0, 0];

  useEffect(() => {
    // Lines from a fan run to their places under a marker that stays put, never across it.
    const className = fixed ? 'z-1' : undefined;
    instance.current = new Marker({ element, anchor, className }).setLngLat([lng, lat]).addTo(map);
    return () => {
      instance.current?.remove();
      instance.current = null;
    };
  }, [map, element, lng, lat, anchor, fixed]);

  // After the marker is made (effects run in order), so a new marker starts in its place in the fan too.
  useEffect(() => {
    instance.current?.setOffset([dx, dy]);
  }, [map, element, lng, lat, anchor, dx, dy]);

  // A pin in a fan reads its turn from here, so it points at the shared spot while its icon stays upright.
  return createPortal(
    <div className="contents" style={{ '--pin-turn': `${turn ?? 0}deg` } as CSSProperties}>
      {marker.content}
    </div>,
    element,
  );
}

function addPoiIcons(map: MapLibreMap, palette: MapPalette) {
  for (const kind of Object.keys(poiKinds) as PoiKind[]) {
    const id = poiImageId(kind, palette);
    if (!map.hasImage(id)) map.addImage(id, drawPoiIcon({ kind, ink: palette.iconInk, halo: palette.iconTile }), { pixelRatio: 2 });
  }
}
