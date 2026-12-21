import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  build: {
    // The Firebase SDK is its own lazily loaded chunk (~170 kB gzipped), only fetched when Firebase is configured.
    chunkSizeWarningLimit: 650,
  },
});
