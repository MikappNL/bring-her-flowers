// Runs after "vite build": writes the public pages besides the home page (seo-pages.js) into dist, so the host can
// serve /privacy with its own head (render.yaml).
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pageHtml, pages } from './seo-pages.js';

const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const index = await readFile(join(dist, 'index.html'), 'utf8');
for (const page of pages.filter((page) => page.file !== 'index.html')) {
  await writeFile(join(dist, page.file), pageHtml(index, page));
}
