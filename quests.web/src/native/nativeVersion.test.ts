// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// A live update only reaches apps whose versionName is the one it was built for (scripts/build-live-update.js). A
// plugin or Capacitor update without a new versionName would send code to phones whose store build lacks what that code
// calls. So this is what the native parts were at the current versionName: when it fails, raise versionName (and
// versionCode) in android/app/build.gradle, update this list, and upload a store build once it is merged.
const nativeParts = {
  versionName: '1.1',
  plugins: {
    '@capacitor/android': '9.2.0',
    '@capacitor/app': '9.0.2',
    '@capacitor/browser': '9.0.2',
    '@capacitor/core': '9.2.0',
    '@capacitor/push-notifications': '9.0.2',
    '@capacitor/share': '9.0.2',
    '@capawesome/capacitor-live-update': '9.0.2',
  },
};

const gradle = readFileSync(new URL('../../android/app/build.gradle', import.meta.url), 'utf8');
const packageJson = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
const lockfile = JSON.parse(readFileSync(new URL('../../package-lock.json', import.meta.url), 'utf8'));

const isNative = (name: string) => /^@capacitor\/|^@capawesome\//.test(name);

describe('native parts', () => {
  it('change only together with versionName', () => {
    const installed = Object.fromEntries(
      Object.keys(packageJson.dependencies)
        .filter(isNative)
        .sort()
        .map((name) => [name, lockfile.packages[`node_modules/${name}`].version]),
    );

    expect({ versionName: gradle.match(/versionName "([\d.]+)"/)?.[1], plugins: installed }).toEqual(nativeParts);
  });
});
