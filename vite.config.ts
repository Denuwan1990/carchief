import { fileURLToPath } from 'node:url';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

import { readDataSource, readMockPort } from './scripts/data-source.mjs';
import { securityHeaders } from './security-headers.ts';

const dataSource = readDataSource(process.env);

/**
 * In HTTP mode the development and preview servers pass /api on to the mock on
 * this computer, so the page speaks to its own origin only: no CORS, and the
 * content policy stays as it is. In production a gateway of the host does this.
 */
const proxy =
  dataSource === 'http'
    ? { '^/api/': { target: `http://127.0.0.1:${String(readMockPort(process.env))}`, changeOrigin: true } }
    : {};

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  // The environment decides alone: a forgotten .env file must not change what is built.
  envDir: false,
  define: { 'import.meta.env.VITE_DATA_SOURCE': JSON.stringify(dataSource) },
  build: {
    // A folder of its own, so `npm run preview` always shows the local build.
    outDir: dataSource === 'http' ? 'dist-http' : 'dist',
    // No source map: it would publish the whole source. docs/security.md has the command for a private one.
    sourcemap: false,
    // Fonts stay files, so the content policy needs no `data:` for fonts. Other small files keep the default.
    assetsInlineLimit: (file) => (file.endsWith('.woff2') ? false : undefined),
    rolldownOptions: {
      treeshake: {
        // These modules only define things, so a build leaves out the adapters and the data that it does not use.
        moduleSideEffects: [{ test: /\/src\/(?:data|services)\//, sideEffects: false }],
      },
    },
  },
  server: { proxy },
  // The browser tests run against the preview server, so they all run under these headers.
  preview: { headers: securityHeaders, proxy },
});
