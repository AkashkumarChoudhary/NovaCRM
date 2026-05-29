import type { Server as HttpServer } from 'node:http';
import { Server as IOServer } from 'socket.io';
import { env } from '../config/env';

let io: IOServer | null = null;

export function initIO(httpServer: HttpServer): IOServer {
  io = new IOServer(httpServer, { cors: { origin: env.CLIENT_ORIGIN, credentials: true } });
  if (env.REDIS_URL) {
    try {
      // Requires: npm i @socket.io/redis-adapter ioredis
      const { createAdapter } = require('@socket.io/redis-adapter');
      const Redis = require('ioredis');
      const pub = new Redis(env.REDIS_URL);
      const sub = pub.duplicate();
      pub.on('error', (e: Error) => console.warn('[socket.io] redis pub error:', e.message));
      sub.on('error', (e: Error) => console.warn('[socket.io] redis sub error:', e.message));
      io.adapter(createAdapter(pub, sub));
      console.log('[socket.io] Redis adapter enabled');
    } catch (e) {
      console.warn('[socket.io] Redis adapter unavailable, using in-memory adapter');
    }
  }
  return io;
}

/** Safe accessor for services. Returns null before init or in tests (emits become no-ops). */
export function getIO(): IOServer | null {
  return io;
}
