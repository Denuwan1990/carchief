import { createServer, type RequestListener, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';

import { afterEach } from 'vitest';

const running = new Set<Server>();

/** Starts a server on a free loopback port and gives its address. It stops after the test. */
export async function listen(server: Server): Promise<string> {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  running.add(server);
  return `http://127.0.0.1:${String((server.address() as AddressInfo).port)}`;
}

/** A server that answers every request with `handler`. */
export const serve = (handler: RequestListener) => listen(createServer(handler));

/** A server that answers every request with one fixed answer. */
export const answer = (status: number, contentType: string, body: string) =>
  serve((_request, response) => {
    response.writeHead(status, { 'Content-Type': contentType }).end(body);
  });

afterEach(async () => {
  await Promise.all(
    [...running].map(
      (server) =>
        new Promise((resolve) => {
          server.close(resolve);
          server.closeAllConnections();
        }),
    ),
  );
  running.clear();
});
