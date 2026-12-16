import { useEffect, useState } from 'react';
import { findNewerWebLayer, liveUpdatesAvailable, markAppReady, prepareWebLayer, startNextWebLayer } from '../native/liveUpdate';

// The plugin goes back to the store build's own web layer when this one does not report ready within its readyTimeout
// (capacitor.config.ts). Running this long without crashing counts as working.
const READY_AFTER_MS = 2_000;
// The start screen is still up this soon after opening. A web layer found later waits for the next start, as the map
// is then on screen and swapping it for the update screen would take away what someone is doing.
const START_WINDOW_MS = 2_000;
// Waiting longer behind the update screen feels stuck, so the app then opens and the download goes on behind it.
const MAX_WAIT_MS = 10_000;
const CHECK_EVERY_MS = 15 * 60_000;

/**
 * Keeps the app's web layer up to date: one found at the start is installed and started right away, one found on
 * coming back starts next time. Returns how far the download at the start is (0 to 1), or null when the app shows as
 * usual.
 */
export function useLiveUpdates(): number | null {
  const [progress, setProgress] = useState<number | null>(null);

  useEffect(() => {
    if (!liveUpdatesAvailable()) return;
    let active = true;
    let ready: Promise<void> | null = null;
    const reportReady = () => (ready ??= markAppReady());
    const startedAt = Date.now();
    let lastCheck = startedAt;
    let waitTimer: ReturnType<typeof setTimeout> | undefined;

    const readyTimer = setTimeout(reportReady, READY_AFTER_MS);

    const updateAtStart = async () => {
      const latest = await findNewerWebLayer(START_WINDOW_MS).catch(() => null);
      if (!latest || !active) return;

      if (Date.now() - startedAt > START_WINDOW_MS) {
        await reportReady();
        await prepareWebLayer(latest);
        return;
      }

      setProgress(0);
      // The plugin only changes the web layer of one that reported ready, and this one runs well enough to show this.
      await reportReady();
      const prepared = prepareWebLayer(latest, setProgress);
      prepared.catch(() => {});
      const tooLong = new Promise<false>((resolve) => (waitTimer = setTimeout(resolve, MAX_WAIT_MS, false)));
      const inTime = await Promise.race([prepared.then(() => true), tooLong]);
      if (inTime) await startNextWebLayer();
      else setProgress(null);
    };

    updateAtStart().catch(() => setProgress(null));

    const checkAgain = () => {
      if (!ready || document.visibilityState !== 'visible' || Date.now() - lastCheck < CHECK_EVERY_MS) return;
      lastCheck = Date.now();
      ready
        .then(() => findNewerWebLayer())
        .then((latest) => latest && prepareWebLayer(latest))
        .catch(() => {});
    };
    document.addEventListener('visibilitychange', checkAgain);

    return () => {
      active = false;
      clearTimeout(readyTimer);
      clearTimeout(waitTimer);
      document.removeEventListener('visibilitychange', checkAgain);
    };
  }, []);

  return progress;
}
