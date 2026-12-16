/// <reference types="@capawesome/capacitor-live-update" />
import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'nl.questpin.app',
  appName: 'Questpin',
  webDir: 'dist',
  plugins: {
    // Dark icons in the status bar: the map under it is light. The night-blue cards never reach that high.
    SystemBars: { style: 'LIGHT' },
    // Live updates from questpin.nl (src/native/liveUpdate.ts). A web layer that has not reported ready within 15
    // seconds of starting goes back to the store build's own and is never tried again, and ones no longer used are
    // removed from the phone.
    LiveUpdate: { readyTimeout: 15_000, autoBlockRolledBackBundles: true, autoDeleteBundles: true },
  },
};

export default config;
