import { fileURLToPath } from 'node:url';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

import { securityHeaders } from './security-headers.ts';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    // No source map: it would publish the whole source. docs/security.md has the command for a private one.
    sourcemap: false,
    // Fonts stay files, so the content policy needs no `data:` for fonts. Other small files keep the default.
    assetsInlineLimit: (file) => (file.endsWith('.woff2') ? false : undefined),
  },
  // The browser tests run against the preview server, so they all run under these headers.
  preview: { headers: securityHeaders },
});
