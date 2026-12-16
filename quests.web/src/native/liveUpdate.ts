import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { LiveUpdate } from '@capawesome/capacitor-live-update';
import { LIVE_BUNDLE_URL, parseLiveBundle, shouldInstall, webBuild, type LiveBundle } from '../lib/liveUpdate';
import { isApp } from './platform';

// Live updates: the app's web layer comes from questpin.nl, where every deploy of the website puts the same code built
// for the app (scripts/build-live-update.js), so the app does not wait for a store release. When a new one starts is
// up to hooks/useLiveUpdates.ts. One that does not report ready in time goes back to the store build's own (readyTimeout
// in capacitor.config.ts), and a new store build always starts on its own.

/** False on the website and against the dev server, where a web layer from questpin.nl would replace the code being worked on. */
export function liveUpdatesAvailable(): boolean {
  return !import.meta.env.DEV && isApp() && Capacitor.isPluginAvailable('LiveUpdate');
}

/** Tells the plugin this web layer started, so it keeps it rather than going back to the store build's own. */
export async function markAppReady(): Promise<void> {
  if (!liveUpdatesAvailable()) return;
  await LiveUpdate.ready();
}

/** A newer web layer for this store build on questpin.nl, or null. The timeout keeps a slow connection from holding up the start. */
export async function findNewerWebLayer(timeoutMs = 30_000): Promise<LiveBundle | null> {
  if (!liveUpdatesAvailable()) return null;
  // The phone's own request: the web view runs on https://localhost, which the website does not let read its files.
  const response = await CapacitorHttp.get({ url: LIVE_BUNDLE_URL, connectTimeout: timeoutMs, readTimeout: timeoutMs });
  const latest = response.status === 200 ? parseLiveBundle(response.data) : null;
  if (!latest) return null;

  const [{ versionName }, next, blocked] = await Promise.all([
    LiveUpdate.getVersionName(),
    LiveUpdate.getNextBundle(),
    LiveUpdate.getBlockedBundles(),
  ]);
  const app = { nativeVersion: versionName, webBuild, nextBundleId: next.bundleId, blockedBundleIds: blocked.bundleIds };
  return shouldInstall(latest, app) ? latest : null;
}

/** Downloads `latest` (the plugin checks it against its checksum) and makes it the web layer of the next start. */
export async function prepareWebLayer(latest: LiveBundle, onProgress?: (fraction: number) => void): Promise<void> {
  const { bundleIds } = await LiveUpdate.getBundles();
  if (!bundleIds.includes(latest.bundleId)) {
    const listener = onProgress
      ? await LiveUpdate.addListener('downloadBundleProgress', (event) => {
          if (event.bundleId === latest.bundleId) onProgress(event.progress);
        })
      : null;
    try {
      const url = new URL(latest.file, LIVE_BUNDLE_URL).href;
      await LiveUpdate.downloadBundle({ url, bundleId: latest.bundleId, checksum: latest.checksum });
    } finally {
      await listener?.remove();
    }
  }
  await LiveUpdate.setNextBundle({ bundleId: latest.bundleId });
}

/** Starts the prepared web layer now instead of on the next start. */
export async function startNextWebLayer(): Promise<void> {
  await LiveUpdate.reload();
}
