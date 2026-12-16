import { poiIcons } from './poiIcons';
import type { PoiKind } from './poi';

const size = 48; // 24 CSS pixels at a pixel ratio of 2, sharp on a phone
const scale = 34 / 24;

/**
 * The icon in the map's ink with a light edge, so it reads on blocks, parks and water alike without a badge around
 * it. The drawings differ in where they sit on their grid, so each is centred on what it really covers.
 */
export function drawPoiIcon({ kind, ink, halo }: { kind: PoiKind; ink: string; halo: string }): ImageData {
  const path = new Path2D(poiIcons[kind]);
  const draw = (context: CanvasRenderingContext2D, dx: number, dy: number) => {
    context.setTransform(scale, 0, 0, scale, dx, dy);
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.lineWidth = 5;
    context.strokeStyle = halo;
    context.stroke(path);
    context.lineWidth = 2;
    context.strokeStyle = ink;
    context.stroke(path);
  };

  const trial = canvas();
  draw(trial, (size - 24 * scale) / 2, (size - 24 * scale) / 2);
  const box = coveredBox(trial.getImageData(0, 0, size, size));

  const final = canvas();
  draw(final, (size - 24 * scale) / 2 + (size - box.right - box.left) / 2, (size - 24 * scale) / 2 + (size - box.bottom - box.top) / 2);
  return final.getImageData(0, 0, size, size);
}

function canvas(): CanvasRenderingContext2D {
  const element = document.createElement('canvas');
  element.width = size;
  element.height = size;
  return element.getContext('2d')!;
}

function coveredBox({ data }: ImageData) {
  let left = size, top = size, right = 0, bottom = 0;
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
