import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// The minute of this build in UTC (yyyymmddhhmm): the app only takes a live update built later than its own web layer.
// scripts/build-live-update.js sets it, so latest.json names the same minute.
const webBuild = process.env.WEB_BUILD ?? new Date().toISOString().replace(/\D/g, '').slice(0, 12);

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss()],
  define: { __WEB_BUILD__: JSON.stringify(webBuild) },
  // public/ holds what only the website uses (the icons to install it, the image for shared links, the manifest,
  // sitemap and robots.txt). The app never shows them, and leaving them out makes every live update 0.35 MB smaller.
  publicDir: mode === 'app' ? false : 'public',
  // MapLibre alone is about 1 MB; the app is the map, so loading it lazily would show nothing sooner. It and React do
  // get chunks of their own, which index.html loads at once beside the app's: their names stay the same from one
  // deploy to the next, so a returning visitor fetches only the app's own code again (63 kB instead of 362 kB with
  // Brotli, measured in December 2026).
  build: {
    chunkSizeWarningLimit: 1500,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'maplibre', test: /node_modules[\\/]maplibre-gl[\\/]/ },
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
          ],
        },
      },
    },
  },
  server: { port: 5173, strictPort: true },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
}));
