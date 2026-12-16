import type { PoiKind } from './poi';

/*
 * Questpin's own map icons on a 24-unit grid: solid shapes (`fill`) with bold lines (`line`), so they read at a glance
 * on a small tile. They are SVG path data, so the map draws them on a canvas with Path2D in its theme's colours.
 */
export const poiIcons: Record<PoiKind, { fill?: string; line?: string }> = {
  supermarket: {
    fill: 'M5.5 7h15l-2.6 8.5H7.3z M8.8 19.5a1.8 1.8 0 1 0 0.01 0z M16.8 19.5a1.8 1.8 0 1 0 0.01 0z',
    line: 'M2.5 4.5h2.4L7.3 15.5h10.6',
  },
  florist: {
    fill: 'M7 3.5l2.7 2.2L12 3l2.3 2.7L17 3.5V8a5 5 0 0 1-10 0z M12 17.5c-3 0-5.2-1.7-5.4-4.3 3 0 5.2 1.7 5.4 4.3z',
    line: 'M12 12v9.5',
  },
  clothes: { fill: 'M8.5 3 2.5 6.3l2.2 5 2.8-1.3V21h9V10l2.8 1.3 2.2-5L15.5 3a3.5 3.5 0 0 1-7 0z' },
  treats: { fill: 'M7.6 12a4.4 4.4 0 1 0 8.8 0 4.4 4.4 0 1 0-8.8 0z M8 10.4 2.5 7.2v9.6L8 13.6z M16 10.4l5.5-3.2v9.6L16 13.6z' },
  liquor: { fill: 'M10 1.5h4v6c1.9 1 3 2.7 3 4.8v8.7a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 7 21v-8.7c0-2.1 1.1-3.8 3-4.8z' },
  jewelry: { fill: 'M6.5 4h11l4 5.2L12 21 2.5 9.2z' },
  watches: {
    fill: 'M8.8 1.5h6.4l.9 4.3H7.9z M8.8 22.5h6.4l.9-4.3H7.9z',
    line: 'M17.6 12a5.6 5.6 0 1 1-11.2 0 5.6 5.6 0 1 1 11.2 0z M12 9.2V12l1.9 1.3',
  },
  care: {
    fill: 'M6.5 10h11v10.5a1.5 1.5 0 0 1-1.5 1.5H8a1.5 1.5 0 0 1-1.5-1.5z M10.2 6.5h3.6V10h-3.6z',
    line: 'M12 6.5V2.8H7.8',
  },
  pharmacy: { fill: 'M8.7 2.5h6.6v6.2h6.2v6.6h-6.2v6.2H8.7v-6.2H2.5V8.7h6.2z' },
  adult: { fill: 'M7.5 2h6.5v11.2l5.2 3.2c1.5.9 2.3 2 2.3 3.3V21h-8.2l-1.4-2.2-.5 2.2H7.9L7.5 18z' },
  food: {
    fill: 'M16 2.5c2.8 1.2 4 5 4 9h-2.5V21.5H15V3z',
    line: 'M4.5 3v5 M11.5 3v5 M4.5 8a3.5 3.5 0 0 0 7 0 M8 3v5 M8 11.5v10',
  },
  drink: {
    fill: 'M4 9h12v4.5a5.5 5.5 0 0 1-5.5 5.5h-1A5.5 5.5 0 0 1 4 13.5z',
    line: 'M16 10.5h1.5a2.6 2.6 0 0 1 0 5.2H16 M7.5 3v3 M12.5 3v3',
  },
  sight: {
    fill: 'M2 9.5 12 2.5l10 7z M2 19.5h20V22H2z',
    line: 'M5.5 12.5v5 M10 12.5v5 M14 12.5v5 M18.5 12.5v5',
  },
  worship: {
    fill: 'M7.5 11 12 5l4.5 6v10.5h-3.2v-4a1.3 1.3 0 0 0-2.6 0v4H7.5z',
    line: 'M12 1v4 M10.2 2.7h3.6 M4 21.5h16',
  },
  green: { fill: 'M12 2l7 9.5h-3.2l3.7 5.5h-15l3.7-5.5H5z', line: 'M12 16.5v5.5' },
  peak: { fill: 'M1 21 8.5 6.5l4.3 7.5 2.9-4.5L23 21z' },
};
