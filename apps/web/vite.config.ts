import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  },
  build: {
    // Hashed files go to dist/assets/ and are cached for a year by CloudFront;
    // everything else (index.html, favicon) is re-checked on every visit. See infra StoreSite.
    assetsDir: 'assets',
    // Off for now: maps would be publicly downloadable from the site. Revisit with error monitoring.
    sourcemap: false,
  },
});
