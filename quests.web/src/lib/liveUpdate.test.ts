import { describe, expect, it } from 'vitest';
import { parseLiveBundle, shouldInstall, type InstalledApp, type LiveBundle } from './liveUpdate';

const latest: LiveBundle = {
  build: '202612161900',
  bundleId: '202612161900-0123456789ab',
  file: '202612161900-0123456789ab.zip',
  checksum: '0123456789abcdef'.repeat(4),
  nativeVersion: '1.0',
};

const app: InstalledApp = { nativeVersion: '1.0', webBuild: '202612161800', nextBundleId: null, blockedBundleIds: [] };

describe('parseLiveBundle', () => {
  it('reads latest.json as an object or as text', () => {
    expect(parseLiveBundle(latest)).toEqual(latest);
    expect(parseLiveBundle(JSON.stringify(latest))).toEqual(latest);
  });

  it('counts anything that does not look exactly right as no update', () => {
    expect(parseLiveBundle('not json')).toBeNull();
    expect(parseLiveBundle(null)).toBeNull();
    expect(parseLiveBundle({ ...latest, build: '2026-12-16' })).toBeNull();
    expect(parseLiveBundle({ ...latest, bundleId: 'public' })).toBeNull();
    expect(parseLiveBundle({ ...latest, file: '../../evil.zip' })).toBeNull();
    expect(parseLiveBundle({ ...latest, file: 'bundle.tar' })).toBeNull();
    expect(parseLiveBundle({ ...latest, checksum: 'abc' })).toBeNull();
    expect(parseLiveBundle({ ...latest, nativeVersion: 1 })).toBeNull();
  });
});

describe('shouldInstall', () => {
  it('takes a newer web layer made for this store build', () => {
    expect(shouldInstall(latest, app)).toBe(true);
  });

  it('never takes one made for another store build, which may call plugins this one lacks', () => {
    expect(shouldInstall(latest, { ...app, nativeVersion: '1.1' })).toBe(false);
  });

  it('only goes forward, so a fresh store build keeps its own newer web layer', () => {
    expect(shouldInstall(latest, { ...app, webBuild: latest.build })).toBe(false);
    expect(shouldInstall(latest, { ...app, webBuild: '202612170800' })).toBe(false);
  });

  it('skips one that already waits for the next start, or that failed to start before', () => {
    expect(shouldInstall(latest, { ...app, nextBundleId: latest.bundleId })).toBe(false);
    expect(shouldInstall(latest, { ...app, blockedBundleIds: [latest.bundleId] })).toBe(false);
  });
});
