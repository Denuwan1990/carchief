import { spawn, type ChildProcess } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

import { rawRequest } from './rawRequest';

const script = fileURLToPath(new URL('../../tools/mock-api/start.mjs', import.meta.url));
const started: ChildProcess[] = [];

function start(options: readonly string[], environment: Readonly<Record<string, string>> = {}) {
  const child = spawn(process.execPath, [script, ...options], {
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, ...environment },
  });
  started.push(child);
  let output = '';
  const text = new Promise<string>((resolve) => {
    const read = (chunk: Buffer) => {
      output += chunk.toString();
      if (output.includes('\n')) resolve(output);
    };
    child.stdout.on('data', read);
    child.stderr.on('data', read);
  });
  return { child, text };
}

afterEach(() => {
  for (const child of started.splice(0)) child.kill();
});

describe('npm run mock-api', () => {
  it('starts from the command line, says where it listens and what it is, and stops when asked', async () => {
    const { child, text } = start(['--port', '0']);
    const output = await text;
    const origin = /http:\/\/127\.0\.0\.1:\d+/.exec(output)?.[0] ?? '';
    expect(output).toMatch(/mock/i);
    expect((await rawRequest(origin, '/api/v1/vehicles/STK165047')).status).toBe(200);
    const ignored = await rawRequest(origin, '/api/v1/vehicles', {
      headers: { 'X-Mock-Scenario': 'unavailable' },
    });
    expect(ignored.status).toBe(200);
    child.kill('SIGTERM');
    expect(await once(child, 'exit')).toEqual([0, null]);
  }, 20_000);

  it.each([
    ['--port', 'abc'],
    ['--port', '70000'],
    ['--host', '0.0.0.0'],
  ])('refuses %s %s', async (...options) => {
    const { child, text } = start(options);
    const [code] = (await once(child, 'exit')) as [number];
    expect(code).toBe(1);
    expect(await text).toMatch(/--port/);
  });

  it('takes its port from MOCK_API_PORT, like the proxy of the site', async () => {
    const { child, text } = start([], { MOCK_API_PORT: 'abc' });
    const [code] = (await once(child, 'exit')) as [number];
    expect(code).toBe(1);
    expect(await text).toMatch(/MOCK_API_PORT/);
  });
});
