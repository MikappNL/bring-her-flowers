// Runs at the end of "npm run build", so every deploy of the website also carries the app's web layer: the same code
// built as `npm run app:build` does, zipped into dist/app-update with latest.json beside it. Installed apps read that
// file and switch to the new web layer (src/native/liveUpdate.ts), without a store release.
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { zipSync } from 'fflate';
import { build } from 'vite';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const target = join(root, 'dist', 'app-update');

// An app only takes a web layer built for its own versionName, which changes whenever the native parts do (CLAUDE.md).
const gradle = await readFile(join(root, 'android', 'app', 'build.gradle'), 'utf8');
const nativeVersion = gradle.match(/versionName "([\d.]+)"/)?.[1];
if (!nativeVersion) throw new Error('build-live-update: versionName not found in android/app/build.gradle.');

// The host's own VITE_API_URL is for the website; the app's comes from .env.app.
delete process.env.VITE_API_URL;
// vite.config.ts builds this minute into the web layer, and latest.json names it, so apps can tell it is newer.
const webBuild = new Date().toISOString().replace(/\D/g, '').slice(0, 12);
process.env.WEB_BUILD = webBuild;
const out = await mkdtemp(join(tmpdir(), 'questpin-app-'));
await build({ root, mode: 'app', logLevel: 'warn', build: { outDir: out, emptyOutDir: true } });

async function files(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries
      // Android leaves files and folders starting with a dot out of the store build (aaptOptions), so this does too.
      .filter((entry) => !entry.name.startsWith('.'))
      .map((entry) => (entry.isDirectory() ? files(join(directory, entry.name)) : [join(directory, entry.name)])),
  );
  return nested.flat();
}

const entries = {};
for (const file of (await files(out)).sort()) {
  entries[relative(out, file).replaceAll('\\', '/')] = await readFile(file);
}
if (!entries['index.html']) throw new Error('build-live-update: the app build has no index.html.');
const zip = zipSync(entries);
await rm(out, { recursive: true, force: true });

const checksum = createHash('sha256').update(zip).digest('hex');
const bundleId = `${webBuild}-${checksum.slice(0, 12)}`;
const file = `${bundleId}.zip`;
await mkdir(target, { recursive: true });
await writeFile(join(target, file), zip);
await writeFile(join(target, 'latest.json'), JSON.stringify({ build: webBuild, bundleId, file, checksum, nativeVersion }, null, 2) + '\n');
console.log(`build-live-update: ${file} (${(zip.length / 1024 / 1024).toFixed(1)} MB) for the app's versionName ${nativeVersion}`);
