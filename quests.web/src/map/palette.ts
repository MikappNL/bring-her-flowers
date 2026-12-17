/**
 * The map's colours per theme, drawn over real OpenStreetMap data. MapLibre paints these itself, so they live here
 * and not in index.css. Every theme has the same keys, so the style needs no theme of its own.
 */
const city = {
  // Lilac-grey blocks between pale streets, bright water, green parks and sandy beaches: a game's city map.
  land: '#9aa1cf',
  farmland: '#a9b0d8',
  building: '#868ec2',
  street: '#dfe1ef',
  road: '#f3ead0',
  motorway: '#f7e2a8',
  casing: '#7b83b6',
  rail: '#7b83b6',
  water: '#3d9fd8',
  waterLabel: '#e6f4ff',
  park: '#86b973',
  wood: '#6fa65f',
  sand: '#efd79c',
  boundary: '#5d6599',
  label: '#ffffff',
  labelHalo: '#1f2442',
  streetLabel: '#2a2f55',
  // The map's own icons: a tile in the street's colour with the street names' ink.
  iconTile: '#dfe1ef',
  iconInk: '#2a2f55',
};

export type MapPalette = typeof city;

// Parchment, brown ink and faded water: the hand-drawn map of an adventure. Our own colours, no game's.
const oldMap: MapPalette = {
  land: '#e9dcbc',
  farmland: '#e1d2aa',
  building: '#d8c69c',
  street: '#f6eed8',
  road: '#f8f1de',
  motorway: '#e3c182',
  casing: '#9c8560',
  rail: '#8a7553',
  water: '#8fb3b4',
  waterLabel: '#2e4a4c',
  park: '#bcc58f',
  wood: '#98a56d',
  sand: '#efe0ad',
  boundary: '#8b4a32',
  label: '#3b2a1a',
  labelHalo: '#f3e8cc',
  streetLabel: '#4a3a28',
  iconTile: '#f6eed8',
  iconInk: '#4a3a28',
};

// Snow, mist and slate: a cold northern map, light like fresh snow so pins and names stay easy to read. Our own colours.
const north: MapPalette = {
  land: '#dde4e8',
  farmland: '#e9eef1',
  building: '#aab7c0',
  street: '#f8fafb',
  road: '#ffffff',
  motorway: '#c2d4de',
  casing: '#8696a0',
  rail: '#5f6d76',
  water: '#58798a',
  waterLabel: '#e8f1f4',
  park: '#c3ccc8',
  wood: '#93a5a1',
  sand: '#e3dfd5',
  boundary: '#4a5862',
  label: '#24303a',
  labelHalo: '#f8fafb',
  streetLabel: '#33424b',
  // Dark slate tiles with a frost drawing, like emblems on a northern map.
  iconTile: '#33424b',
  iconInk: '#eef3f5',
};

export const mapThemes = { city, oldMap, north } satisfies Record<string, MapPalette>;

export type MapTheme = keyof typeof mapThemes;
