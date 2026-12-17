import type { ExpressionSpecification, LayerSpecification, StyleSpecification } from 'maplibre-gl';
import { mapThemes, type MapPalette } from './palette';
import { poiIconExpression, poiImageId, poiTiers } from './poi';

/*
 * Our own style over OpenFreeMap's vector tiles (the OpenMapTiles schema): free, without a key or a limit on views,
 * for the whole world. Only what a quest needs to be found shows: no shops, bus stops or road numbers.
 * https://openfreemap.org, data © OpenStreetMap contributors (the attribution control shows both).
 */
const tiles = 'https://tiles.openfreemap.org/planet';
const glyphs = 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf';
const boldFont = ['Noto Sans Bold'];
const regularFont = ['Noto Sans Regular'];
// Places are named in italics, as maps have long done, so a shop's name never reads as the street it is on.
const placeFont = ['Noto Sans Italic'];

// Widths grow with the zoom, so streets read as a grid when zoomed in and fade to lines when zoomed out.
function width(stops: [zoom: number, px: number][]): ExpressionSpecification {
  return ['interpolate', ['exponential', 1.4], ['zoom'], ...stops.flat()];
}

const minorClasses = ['minor', 'service', 'track'];
const majorClasses = ['primary', 'secondary', 'tertiary', 'trunk'];

const localName: ExpressionSpecification = ['coalesce', ['get', 'name'], ['get', 'name:latin']];

export function questMapStyle(c: MapPalette = mapThemes.city): StyleSpecification {
  return {
    version: 8,
    glyphs,
    sources: {
      openmaptiles: {
        type: 'vector',
        url: tiles,
        attribution:
          '<a href="https://openfreemap.org" target="_blank" rel="noreferrer">OpenFreeMap</a> © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>',
      },
      // The circle round an open quest that is ticked off at the spot; MapView fills it in (see lib/atSpot.ts).
      spot: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
      // Homes friends share roughly: only a circle, since the circle is all we know to show (see lib/homes.ts).
      homes: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
    },
    layers: [
      { id: 'land', type: 'background', paint: { 'background-color': c.land } },
      {
        id: 'farmland',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'landcover',
        filter: ['in', ['get', 'class'], ['literal', ['farmland', 'grass']]],
        paint: { 'fill-color': c.farmland },
      },
      {
        id: 'wood',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'landcover',
        filter: ['==', ['get', 'class'], 'wood'],
        paint: { 'fill-color': c.wood },
      },
      {
        id: 'park',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'park',
        paint: { 'fill-color': c.park },
      },
      {
        id: 'green-landuse',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'landuse',
        filter: ['in', ['get', 'class'], ['literal', ['cemetery', 'pitch', 'stadium']]],
        paint: { 'fill-color': c.park },
      },
      {
        id: 'sand',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'landcover',
        filter: ['==', ['get', 'class'], 'sand'],
        paint: { 'fill-color': c.sand },
      },
      {
        id: 'water',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'water',
        filter: ['!=', ['get', 'brunnel'], 'tunnel'],
        paint: { 'fill-color': c.water },
      },
      {
        id: 'waterway',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'waterway',
        filter: ['!=', ['get', 'brunnel'], 'tunnel'],
        paint: { 'line-color': c.water, 'line-width': width([[10, 0.5], [18, 6]]) },
      },
      {
        id: 'building',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'building',
        minzoom: 14,
        paint: { 'fill-color': c.building },
      },
      {
        id: 'road-casing',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: ['in', ['get', 'class'], ['literal', ['motorway', ...majorClasses]]],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': c.casing, 'line-width': width([[8, 1.5], [18, 30]]) },
      },
      {
        id: 'street',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: ['in', ['get', 'class'], ['literal', minorClasses]],
        minzoom: 12,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': c.street, 'line-width': width([[12, 0.5], [18, 14]]) },
      },
      {
        id: 'road',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: ['in', ['get', 'class'], ['literal', majorClasses]],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': c.road, 'line-width': width([[8, 1], [18, 26]]) },
      },
      {
        id: 'motorway',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: ['==', ['get', 'class'], 'motorway'],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': c.motorway, 'line-width': width([[6, 1], [18, 28]]) },
      },
      {
        id: 'rail',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: ['==', ['get', 'class'], 'rail'],
        minzoom: 11,
        paint: { 'line-color': c.rail, 'line-width': width([[11, 0.5], [18, 3]]), 'line-dasharray': [3, 2] },
      },
      {
        id: 'boundary',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'boundary',
        filter: ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1]],
        paint: { 'line-color': c.boundary, 'line-width': 1.5, 'line-dasharray': [4, 3] },
      },
      { id: 'home-area', type: 'fill', source: 'homes', paint: { 'fill-color': c.spotRing, 'fill-opacity': 0.1 } },
      {
        id: 'home-line',
        type: 'line',
        source: 'homes',
        paint: { 'line-color': c.spotRing, 'line-width': 2, 'line-dasharray': [1, 1.5] },
      },
      { id: 'spot-area', type: 'fill', source: 'spot', paint: { 'fill-color': c.spotRing, 'fill-opacity': 0.14 } },
      {
        id: 'spot-line',
        type: 'line',
        source: 'spot',
        paint: { 'line-color': c.spotRing, 'line-width': 2.5, 'line-dasharray': [2, 1.5] },
      },
      {
        id: 'street-name',
        type: 'symbol',
        source: 'openmaptiles',
        'source-layer': 'transportation_name',
        minzoom: 16,
        layout: {
          'symbol-placement': 'line',
          'text-field': localName,
          'text-font': regularFont,
          'text-size': 12,
        },
        paint: { 'text-color': c.streetLabel, 'text-halo-color': c.street, 'text-halo-width': 1.5 },
      },
      {
        id: 'water-name',
        type: 'symbol',
        source: 'openmaptiles',
        'source-layer': 'water_name',
        layout: { 'text-field': localName, 'text-font': regularFont, 'text-size': 13 },
        paint: { 'text-color': c.waterLabel, 'text-halo-color': c.water, 'text-halo-width': 1 },
      },
      // Each tier is its own layer. MapLibre places the top layer's symbols first, so the tiers go in reversed: what
      // people know a place by never gives way to a shop.
      ...[...poiTiers].reverse().map(
        (tier): LayerSpecification => ({
          id: `poi-${tier.id}`,
          type: 'symbol',
          source: 'openmaptiles',
          'source-layer': 'poi',
          minzoom: tier.minzoom,
          filter: ['!=', poiIconExpression(c, tier.kinds), ''],
          layout: {
            'icon-image': poiIconExpression(c, tier.kinds),
            'icon-padding': 6,
            // OpenMapTiles ranks the better-known places first.
            'symbol-sort-key': ['get', 'rank'],
            'text-field': localName,
            'text-font': placeFont,
            'text-size': 11.5,
            'text-anchor': 'top',
            'text-offset': [0, 1.2],
            'text-max-width': 8,
            // An icon only shows with its name: a row of nameless icons says little and crowds the streets.
            'text-optional': false,
          },
          paint: { 'text-color': c.streetLabel, 'text-halo-color': c.land, 'text-halo-width': 1.5 },
        }),
      ),
      {
        id: 'peak',
        type: 'symbol',
        source: 'openmaptiles',
        'source-layer': 'mountain_peak',
        minzoom: 11,
        filter: ['==', ['get', 'class'], 'peak'],
        layout: {
          'icon-image': poiImageId('peak', c),
          'text-field': localName,
          'text-font': placeFont,
          'text-size': 11.5,
          'text-anchor': 'top',
          'text-offset': [0, 1.2],
          'text-optional': true,
        },
        paint: { 'text-color': c.label, 'text-halo-color': c.labelHalo, 'text-halo-width': 1.5 },
      },
      {
        id: 'place-name',
        type: 'symbol',
        source: 'openmaptiles',
        'source-layer': 'place',
        filter: ['in', ['get', 'class'], ['literal', ['city', 'town', 'village', 'suburb', 'neighbourhood']]],
        layout: {
          'text-field': localName,
          'text-font': boldFont,
          'text-size': ['match', ['get', 'class'], 'city', 22, 'town', 18, 'village', 15, 13],
          'text-max-width': 8,
        },
        paint: { 'text-color': c.label, 'text-halo-color': c.labelHalo, 'text-halo-width': 2 },
      },
      {
        id: 'country-name',
        type: 'symbol',
        source: 'openmaptiles',
        'source-layer': 'place',
        filter: ['==', ['get', 'class'], 'country'],
        maxzoom: 7,
        layout: { 'text-field': localName, 'text-font': boldFont, 'text-size': 16, 'text-transform': 'uppercase' },
        paint: { 'text-color': c.label, 'text-halo-color': c.labelHalo, 'text-halo-width': 2 },
      },
    ],
  };
}
