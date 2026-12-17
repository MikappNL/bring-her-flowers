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
  // The circle round a quest that is ticked off at the spot: the app's pink.
  spotRing: '#ff5ca8',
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
  spotRing: '#c2306f',
};

// Snow on stone, green valleys, dark pine woods and fjord water, with the northern lights in the big roads and
// borders: a northern map, light like fresh snow so pins and names stay easy to read. Our own colours.
const north: MapPalette = {
  land: '#e8e9e3',
  farmland: '#d3dcc4',
  building: '#c2bbb0',
  street: '#fbfaf6',
  road: '#ffffff',
  motorway: '#a3dcc6',
  casing: '#8e887e',
  rail: '#5d5a54',
  water: '#41707f',
  waterLabel: '#e6f2f2',
  park: '#b9cca6',
  wood: '#6a8a6c',
  sand: '#e4dac5',
  boundary: '#7b62a6',
  label: '#26302c',
  labelHalo: '#fbfaf6',
  streetLabel: '#3a403b',
  // Dark pine tiles with a snow-white drawing, like emblems on a northern map.
  iconTile: '#2f3d37',
  iconInk: '#f4f2eb',
  // No pink in the North: the circle is drawn in the dark pine of the icon tiles.
  spotRing: '#2f3d37',
};

export const mapThemes = { city, oldMap, north } satisfies Record<string, MapPalette>;

export type MapTheme = keyof typeof mapThemes;
