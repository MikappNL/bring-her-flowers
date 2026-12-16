import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// The minute of this build in UTC (yyyymmddhhmm): the app only takes a live update built later than its own web layer.
// scripts/build-live-update.js sets it, so latest.json names the same minute.
const webBuild = process.env.WEB_BUILD ?? new Date().toISOString().replace(/\D/g, '').slice(0, 12);

export default defineConfig({
  plugins: [react(), tailwindcss()],
  define: { __WEB_BUILD__: JSON.stringify(webBuild) },
  // MapLibre alone is about 1 MB; the app is the map, so splitting it off would load nothing sooner.
  build: { chunkSizeWarningLimit: 1500 },
  server: { port: 5173, strictPort: true },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
});
