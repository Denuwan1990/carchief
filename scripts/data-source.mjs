/*
 * The two settings of the HTTP mode, read from the environment and checked, so
 * a spelling mistake stops the build instead of publishing the wrong one.
 */

/**
 * @param {Readonly<Record<string, string | undefined>>} environment
 * @returns {'local' | 'http'} Where the application gets its data. `local` is the default.
 */
export function readDataSource({ VITE_DATA_SOURCE: value = 'local' }) {
  if (value === 'local' || value === 'http') return value;
  throw new Error(`VITE_DATA_SOURCE must be "local" or "http", not ${JSON.stringify(value)}.`);
}

/**
 * @param {Readonly<Record<string, string | undefined>>} environment
 * @returns {number} The port of the mock API on this computer.
 */
export function readMockPort({ MOCK_API_PORT: value = '8787' }) {
  const port = Number(value);
  if (/^\d+$/.test(value) && port >= 1 && port <= 65535) return port;
  throw new Error(`MOCK_API_PORT must be a port number, not ${JSON.stringify(value)}.`);
}
