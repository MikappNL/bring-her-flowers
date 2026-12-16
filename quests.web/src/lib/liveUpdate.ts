import { siteUrl } from './app';

// Set by vite.config.ts at build time: the minute this web layer was built, in UTC, as yyyymmddhhmm.
declare const __WEB_BUILD__: string;

/** When the web layer that runs was built; later builds have a larger number. */
export const webBuild = __WEB_BUILD__;

/** Written by scripts/build-live-update.js on every deploy of the website, next to the zip it names. */
export const LIVE_BUNDLE_URL = `${siteUrl}/app-update/latest.json`;

/** The app's web layer as built from the newest merge to `main`, which the app can switch to without the store. */
export interface LiveBundle {
  /** The `webBuild` inside. */
  build: string;
  /** The build plus the start of the checksum, so two builds never share an id. */
  bundleId: string;
  /** The zip's name, next to latest.json. */
  file: string;
  /** SHA-256 of the zip in hex; the plugin refuses a download that does not match. */
  checksum: string;
  /** The store build's `versionName` it was built for. */
  nativeVersion: string;
}

/** The app as it runs now. */
export interface InstalledApp {
  /** The installed store build's `versionName`. */
  nativeVersion: string;
  /** The `webBuild` of the web layer that runs. */
  webBuild: string;
  /** The web layer that waits for the next start, if any. */
  nextBundleId: string | null;
  /** Web layers that did not start in time and went back to the store build's own. */
  blockedBundleIds: string[];
}

const build = /^\d{12}$/;
const version = /^\d+(\.\d+)*$/;
const name = /^[\w.-]+$/;

/** latest.json comes from outside the app, so anything that does not look exactly right counts as no update. */
export function parseLiveBundle(value: unknown): LiveBundle | null {
  let data = value;
  if (typeof data === 'string') {
    try {
      data = JSON.parse(data);
    } catch {
      return null;
    }
  }
  if (typeof data !== 'object' || data === null) return null;
  const { build: bundleBuild, bundleId, file, checksum, nativeVersion } = data as Record<string, unknown>;
  if (typeof bundleBuild !== 'string' || !build.test(bundleBuild)) return null;
  // "public" is the plugin's own name for the store build's web layer.
  if (typeof bundleId !== 'string' || !name.test(bundleId) || bundleId === 'public') return null;
  if (typeof file !== 'string' || !name.test(file) || !file.endsWith('.zip') || file.startsWith('.')) return null;
  if (typeof checksum !== 'string' || !/^[0-9a-f]{64}$/.test(checksum)) return null;
  if (typeof nativeVersion !== 'string' || !version.test(nativeVersion)) return null;
  return { build: bundleBuild, bundleId, file, checksum, nativeVersion };
}

/**
 * Whether to download `latest` and start with it next time. Only for the exact store build it was made for: a web
 * layer may call a plugin that only a newer build has. Only forward, so a fresh store build never swaps its own web
 * layer for an older one, and never a web layer that already failed to start once.
 */
export function shouldInstall(latest: LiveBundle, app: InstalledApp): boolean {
  return (
    latest.nativeVersion === app.nativeVersion &&
    latest.bundleId !== app.nextBundleId &&
    !app.blockedBundleIds.includes(latest.bundleId) &&
    Number(latest.build) > Number(app.webBuild)
  );
}
