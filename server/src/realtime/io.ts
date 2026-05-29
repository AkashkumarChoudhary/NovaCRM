import type { Server as HttpServer } from 'node:http';
import { Server as IOServer } from 'socket.io';
import { env } from '../config/env';

let io: IOServer | null = null;

export function initIO(httpServer: HttpServer): IOServer {
  io = new IOServer(httpServer, {
    cors: { origin: env.CLIENT_ORIGIN, credentials: true },
  });
  return io;
}

/** Safe accessor for services. Returns null before init or in tests (emits become no-ops). */
export function getIO(): IOServer | null {
  return io;
}
