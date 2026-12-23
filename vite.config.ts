import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset paths, so the build also works under a sub-path such as GitHub Pages' /movie-night-matcher/.
  base: './',
  plugins: [react()],
  build: {
    // The Firebase SDK is its own lazily loaded chunk (~170 kB gzipped), only fetched when Firebase is configured.
    chunkSizeWarningLimit: 650,
  },
});
