// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Parses the tokens from index.css and checks every text/background pair the UI uses for text against WCAG AA
// (4.5:1). A new shade that is too light fails here instead of in someone's eyes.
const css = readFileSync(new URL('./index.css', import.meta.url), 'utf8');

function tokens(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  const block = css.slice(start, css.indexOf('}', start));
  return Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((match) => [match[1], match[2]]));
}

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(foreground: string, background: string): number {
  const [light, dark] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

const pairs: [text: string, background: string][] = [
  ['on-night', 'night'],
  ['on-night', 'night-raised'],
  ['on-night-muted', 'night'],
  ['on-night-muted', 'night-raised'],
  ['accent', 'night'],
  ['accent', 'night-raised'],
  ['on-accent', 'accent'],
  ['on-accent', 'accent-hover'],
  ['done', 'night'],
  // The icon on the light drop of your own quest's pin.
  ['night', 'on-night'],
  ['night-line', 'on-night'],
  ...['pink', 'orange', 'yellow', 'green', 'teal', 'blue', 'violet', 'coral'].map(
    (colour): [string, string] => ['on-accent', `avatar-${colour}`],
  ),
];

// The North theme dresses the buttons and cards in its own colours over the same names; the rest comes from :root.
const themes = { city: tokens(':root'), north: { ...tokens(':root'), ...tokens('[data-theme="north"]') } };

describe.each(Object.entries(themes))('theme %s', (_, theme) => {
  it.each(pairs)('%s on %s reads at 4.5:1 or more', (text, background) => {
    expect(theme[text], text).toBeDefined();
    expect(theme[background], background).toBeDefined();
    expect(contrast(theme[text], theme[background])).toBeGreaterThanOrEqual(4.5);
  });
});

it('gives the North theme colours of its own', () => {
  expect(Object.keys(tokens('[data-theme="north"]'))).toContain('accent');
});
