import { poiIcons } from './poiIcons';
import type { PoiKind } from './poi';

const size = 48; // 24 CSS pixels at a pixel ratio of 2, sharp on a phone
const border = 3;
const glyph = 32;

/**
 * A square tile with straight corners, like Questpin's cards: the theme's light street colour with an ink edge, and
 * the icon in ink, centred on what its drawing really covers.
 */
export function drawPoiIcon({ kind, ink, halo }: { kind: PoiKind; ink: string; halo: string }): ImageData {
  const context = canvas();
  context.fillStyle = ink;
  context.fillRect(0, 0, size, size);
  context.fillStyle = halo;
  context.fillRect(border, border, size - 2 * border, size - 2 * border);

  const shape = drawGlyph(canvas(), kind, ink, 0, 0);
  const box = coveredBox(shape.getImageData(0, 0, size, size));
  drawGlyph(context, kind, ink, (size - box.right - box.left) / 2, (size - box.bottom - box.top) / 2);
  return context.getImageData(0, 0, size, size);
}

function drawGlyph(context: CanvasRenderingContext2D, kind: PoiKind, ink: string, dx: number, dy: number) {
  const { fill, line } = poiIcons[kind];
  const offset = (size - glyph) / 2;
  context.setTransform(glyph / 24, 0, 0, glyph / 24, offset + dx, offset + dy);
  context.fillStyle = ink;
  context.strokeStyle = ink;
  context.lineWidth = 2.6;
  context.lineCap = 'round';
  context.lineJoin = 'round';
  if (fill) context.fill(new Path2D(fill));
  if (line) context.stroke(new Path2D(line));
  context.setTransform(1, 0, 0, 1, 0, 0);
  return context;
}

function canvas(): CanvasRenderingContext2D {
  const element = document.createElement('canvas');
  element.width = size;
  element.height = size;
  return element.getContext('2d')!;
}

function coveredBox({ data }: ImageData) {
  let left = size;
  let top = size;
  let right = 0;
  let bottom = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (data[(y * size + x) * 4 + 3] === 0) continue;
      left = Math.min(left, x);
      right = Math.max(right, x + 1);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y + 1);
    }
  }
  return { left, top, right, bottom };
}
