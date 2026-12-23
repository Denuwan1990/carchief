import { parseArgs } from 'node:util';

import { createServer } from 'vite';

import { readMockPort } from '../../scripts/data-source.mjs';

/*
 * Starts the mock API on this computer: npm run mock-api
 * Vite loads the TypeScript and the photographs; plain Node cannot read them.
 */

const usage = 'Use: npm run mock-api -- [--port 8787] [--allow-scenarios]';

/** @param {number} defaultPort */
function readOptions(defaultPort) {
  try {
    const { values } = parseArgs({
      options: {
        port: { type: 'string', default: String(defaultPort) },
        'allow-scenarios': { type: 'boolean', default: false },
      },
    });
    const port = Number(values.port);
    if (!/^\d+$/.test(values.port) || port > 65535) return null;
    return { port, allowScenarios: values['allow-scenarios'] };
  } catch {
    return null;
  }
}

/** The port that the proxy of the site uses too, so one variable is enough for both. */
function readDefaultPort() {
  try {
    return readMockPort(process.env);
  } catch (error) {
    console.error(error instanceof Error ? error.message : usage);
    process.exit(1);
  }
}

const options = readOptions(readDefaultPort());
if (options === null) {
  console.error(usage);
  process.exit(1);
}

const vite = await createServer({
  appType: 'custom',
  logLevel: 'error',
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
});
const { startMockServer } = /** @type {typeof import('./server.ts')} */ (
  await vite.ssrLoadModule('/tools/mock-api/server.ts')
);

try {
  const { server, url } = await startMockServer(options);
  console.log(
    `CarChief mock API at ${url}/api/v1: invented vehicles, for this computer only, stores no request.` +
      (options.allowScenarios ? ' Test scenarios are on.' : ''),
  );
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => {
      server.close();
      server.closeAllConnections();
      process.exit(0);
    });
  }
} catch (error) {
  const inUse = error instanceof Error && 'code' in error && error.code === 'EADDRINUSE';
  console.error(
    inUse ? `Port ${options.port} is in use. ${usage}` : `The mock API could not start. ${usage}`,
  );
  process.exitCode = 1;
} finally {
  await vite.close();
}
