import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { createServer, type Server as HttpServer } from 'node:http';
import { io as ioClient, type Socket as ClientSocket } from 'socket.io-client';
import type { Server as IOServer } from 'socket.io';
import { initIO } from './io';
import { registerSocketHandlers } from './handlers';
import { presence } from './presence';
import { signAccessToken } from '../lib/tokens';

let httpServer: HttpServer;
let io: IOServer;
let port: number;
const clients: ClientSocket[] = [];

function connectClient(token?: string): ClientSocket {
  const client = ioClient(`http://localhost:${port}`, {
    auth: token ? { token } : {},
    transports: ['websocket'],
    reconnection: false,
  });
  clients.push(client);
  return client;
}

/** Waits until `predicate()` resolves truthy, polling, else rejects after `timeoutMs`. */
async function waitFor(predicate: () => Promise<boolean> | boolean, timeoutMs = 2000): Promise<void> {
  const start = Date.now();
  // eslint-disable-next-line no-constant-condition
  while (true) {
    if (await predicate()) return;
    if (Date.now() - start > timeoutMs) throw new Error('waitFor timed out');
    await new Promise((r) => setTimeout(r, 20));
  }
}

beforeAll(async () => {
  httpServer = createServer();
  io = initIO(httpServer);
  registerSocketHandlers(io);
  await new Promise<void>((resolve) => httpServer.listen(0, resolve));
  const addr = httpServer.address();
  if (!addr || typeof addr === 'string') throw new Error('could not determine server port');
  port = addr.port;
});

afterEach(async () => {
  // Disconnect any clients created during a test and let presence settle.
  while (clients.length) clients.pop()?.disconnect();
  await waitFor(async () => (await presence.onlineUsers()).length === 0).catch(() => undefined);
});

afterAll(async () => {
  io.close();
  await new Promise<void>((resolve) => httpServer.close(() => resolve()));
});

describe('socket lifecycle handlers', () => {
  it('connects a client with a valid token', async () => {
    const token = signAccessToken({ sub: 'u1', role: 'ADMIN' });
    const client = connectClient(token);
    await new Promise<void>((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('connect timeout')), 2000);
      client.on('connect', () => { clearTimeout(t); resolve(); });
      client.on('connect_error', (e) => { clearTimeout(t); reject(e); });
    });
    expect(client.connected).toBe(true);
  });

  it('rejects a client with a missing/invalid token via connect_error', async () => {
    const client = connectClient(); // no token
    const err = await new Promise<Error>((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('expected connect_error but none arrived')), 2000);
      client.on('connect_error', (e) => { clearTimeout(t); resolve(e as Error); });
      client.on('connect', () => { clearTimeout(t); reject(new Error('unexpectedly connected')); });
    });
    expect(err.message).toBe('UNAUTHORIZED');
    expect(client.connected).toBe(false);
  });

  it('marks the user online and includes them in presence:list', async () => {
    const token = signAccessToken({ sub: 'u1', role: 'ADMIN' });
    const client = connectClient(token);
    await new Promise<void>((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('connect timeout')), 2000);
      client.on('connect', () => { clearTimeout(t); resolve(); });
    });

    await waitFor(() => presence.isOnline('u1'));
    expect(await presence.isOnline('u1')).toBe(true);

    const list = await new Promise<string[]>((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('presence:list timeout')), 2000);
      client.on('presence:list', (users: string[]) => { clearTimeout(t); resolve(users); });
      client.emit('presence:list');
    });
    expect(Array.isArray(list)).toBe(true);
    expect(list).toContain('u1');
  });

  it('marks the user offline after disconnect', async () => {
    const token = signAccessToken({ sub: 'u1', role: 'ADMIN' });
    const client = connectClient(token);
    await new Promise<void>((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('connect timeout')), 2000);
      client.on('connect', () => { clearTimeout(t); resolve(); });
    });
    await waitFor(() => presence.isOnline('u1'));

    client.disconnect();

    await waitFor(async () => !(await presence.isOnline('u1')));
    expect(await presence.isOnline('u1')).toBe(false);
  });
});
