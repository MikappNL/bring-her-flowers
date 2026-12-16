import type { PoiKind } from './poi';

/*
 * Questpin's own map icons, drawn on a 24-unit grid with round 2-unit lines like the rest of the app. They are SVG
 * path data, so the map can draw them on a canvas with Path2D in the colours of its theme.
 */
export const poiIcons: Record<PoiKind, string> = {
  supermarket: 'M2.5 5h2.5l2.2 10.5h10.3l2.3-7.5H6 M9 19.5a1 1 0 1 0 0.01 0 M16.5 19.5a1 1 0 1 0 0.01 0',
  florist: 'M12 21.5V12 M12 17.5c-2.8 0-4.8-1.6-5-4 2.8 0 4.8 1.6 5 4z M7.5 3.5l2.5 2 2-2.5 2 2.5 2.5-2V8a4.5 4.5 0 0 1-9 0z',
  luxury: 'M6.5 4h11l3.5 5-9 11.5L3 9z M3 9h18 M9 4l-0.5 5L12 20.5 15.5 9 15 4',
  adult: 'M8 2.5h5.5v11l5.3 3.3c1.4.9 2.2 1.9 2.2 3.2v1H13l-1.6-2.3L11 21H8.5L8 18z',
  food: 'M6.5 3v5.5a2.5 2.5 0 0 0 5 0V3 M9 11v10 M16.5 21V3c2.2 1.2 3 4.5 3 8h-3',
  drink: 'M4.5 9h11v4.5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z M15.5 10.5h1.8a2.5 2.5 0 0 1 0 5h-1.8 M8 3.5v2.5 M12 3.5v2.5',
  sight: 'M2.5 9.5 12 3l9.5 6.5z M5 21V12.5 M9.7 21V12.5 M14.3 21V12.5 M19 21V12.5 M2.5 21h19',
  worship: 'M12 1.5v3.5 M10.3 3h3.4 M7.5 10.5 12 5l4.5 5.5 M8.5 10.5V21 M15.5 10.5V21 M4.5 21h15 M10.5 21v-4a1.5 1.5 0 0 1 3 0v4',
  green: 'M12 21.5V16 M12 2.5l6.5 8.5h-3l3.5 5H5l3.5-5h-3z',
  peak: 'M1.5 20.5 8.5 7l4.2 7.5L15.5 10l7 10.5z M6.3 11.3l2.2 1.5 2-1.6',
};
