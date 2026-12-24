import { defineConfig } from 'vite';

// Relative base so the build works on GitHub Pages (/interactive-talent-map/) and any static host.
export default defineConfig({
  base: './',
  build: { target: 'es2020', chunkSizeWarningLimit: 900 },
});
