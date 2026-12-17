import { atSpotLine } from './atSpot';
import type { Locale } from '../i18n/locale';

/** Breaks a title between words into at most `max` lines of `width`; a longer one ends in an ellipsis. */
export function wrapLines(text: string, measure: (text: string) => number, width: number, max: number): string[] {
  const lines: string[] = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const last = lines.at(-1);
    if (last !== undefined && measure(`${last} ${word}`) <= width) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  if (lines.length <= max) return lines;

  const kept = lines.slice(0, max);
  let last = kept[max - 1];
  while (last.includes(' ') && measure(`${last}…`) > width) last = last.slice(0, last.lastIndexOf(' '));
  kept[max - 1] = `${last}…`;
  return kept;
}

export function posterFileName(title: string): string {
  const slug = title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `questpin-${slug || 'quest'}.png`;
}

/** `when` is the quest's time line with the day by name, or null for a quest without times. */
type Poster = { title: string; points: number; maker: string; onlyAtSpot: boolean; when: string | null; url: string; locale: Locale };

// A5 at 150 dots per inch: sharp enough to print, small enough to send.
const width = 1240;
const height = 1748;
const margin = 96;

/**
 * The poster for a public quest, in the app's own look: the title on night blue, the reward in pink and the QR code on
 * white, which every camera reads. Drawn on a canvas, so it becomes one picture to print or send.
 */
export async function drawPoster({ title, points, maker, onlyAtSpot, when, url, locale }: Poster): Promise<HTMLCanvasElement> {
  const nl = locale === 'nl';
  const colour = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const [night, onNight, muted, accent] = ['--night', '--on-night', '--on-night-muted', '--accent'].map(colour);
  await Promise.all([document.fonts.load('800 120px "Saira Variable"'), document.fonts.load('400 52px "Saira Variable"')]);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d')!;
  const heading = (size: number) => {
    context.font = `800 ${size}px "Saira Variable", sans-serif`;
    context.fontStretch = 'extra-condensed';
  };
  const body = (size: number) => {
    context.font = `400 ${size}px "Saira Variable", sans-serif`;
    context.fontStretch = 'normal';
  };

  context.fillStyle = night;
  context.fillRect(0, 0, width, height);
  context.fillStyle = accent;
  context.fillRect(0, 0, width, 20);

  context.textBaseline = 'alphabetic';
  heading(124);
  context.fillStyle = onNight;
  const lines = wrapLines(title.toUpperCase(), (text) => context.measureText(text).width, width - 2 * margin, 3);
  let y = 220;
  for (const line of lines) {
    context.fillText(line, margin, y);
    y += 124;
  }

  body(52);
  context.fillStyle = accent;
  context.fillText(nl ? `+${points} punten van ${maker}` : `+${points} points from ${maker}`, margin, y + 10);
  // A photo of the code travels easily, so whoever scans it learns here when and how it is done.
  body(44);
  context.fillStyle = muted;
  const notes = [when, onlyAtSpot ? atSpotLine[locale] : null].filter((note) => note !== null);
  notes.forEach((note, index) => context.fillText(note, margin, y + 80 + index * 64));

  const { create } = await import('qrcode');
  const qr = create(url, { errorCorrectionLevel: 'M' });
  const modules = qr.modules.size;
  const side = 680;
  const cell = Math.floor(side / (modules + 8));
  const box = cell * (modules + 8);
  const left = (width - box) / 2;
  const top = height - 300 - box;
  // Night blue on white is as dark as a camera needs, so the code keeps to the app's own colours.
  context.fillStyle = onNight;
  context.fillRect(left, top, box, box);
  context.fillStyle = night;
  for (let row = 0; row < modules; row++) {
    for (let column = 0; column < modules; column++) {
      if (qr.modules.get(row, column)) context.fillRect(left + (column + 4) * cell, top + (row + 4) * cell, cell, cell);
    }
  }

  context.textAlign = 'center';
  heading(84);
  context.fillStyle = onNight;
  context.fillText(nl ? 'SCAN EN DOE MEE' : 'SCAN AND JOIN IN', width / 2, height - 170);
  body(40);
  context.fillStyle = muted;
  context.fillText('questpin.nl', width / 2, height - 100);
  return canvas;
}
