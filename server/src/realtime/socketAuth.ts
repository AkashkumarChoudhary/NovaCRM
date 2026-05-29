import type { Socket } from 'socket.io';
import { verifyAccessToken } from '../lib/tokens';
import type { Role } from '@prisma/client';

export interface SocketUser { id: string; role: Role }

export function resolveSocketUser(token: string | undefined): SocketUser | null {
  if (!token) return null;
  try {
    const claims = verifyAccessToken(token);
    return { id: claims.sub, role: claims.role };
  } catch {
    return null;
  }
}

/** Socket.IO middleware: reads token from handshake auth or query, attaches `data.user`. */
export function socketAuthMiddleware(socket: Socket, next: (err?: Error) => void) {
  const token =
    (socket.handshake.auth?.token as string | undefined) ??
    (socket.handshake.query?.token as string | undefined);
  const user = resolveSocketUser(token);
  if (!user) return next(new Error('UNAUTHORIZED'));
  socket.data.user = user;
  next();
}
