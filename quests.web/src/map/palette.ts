/**
 * The map's colours: lilac-grey blocks between pale streets, bright water, green parks and sandy beaches, the look of
 * a game's city map drawn over real OpenStreetMap data. MapLibre paints these itself, so they live here and not in
 * index.css.
 */
export const mapPalette = {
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
} as const;
