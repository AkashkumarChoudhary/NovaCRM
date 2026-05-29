import { io, Socket } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL as string;
let socket: Socket | null = null;

export function connectSocket(token: string): Socket {
  // Note: updating `socket.auth` on an already-created socket only affects the
  // NEXT handshake (reconnect). The server reads the handshake token once and
  // does not re-verify per message, so a refreshed token does NOT reach the
  // server for a live connection. This is intentional: a refreshed token is the
  // same user/role and the connection has no server-side expiry enforcement.
  if (socket) { socket.auth = { token }; if (!socket.connected) socket.connect(); return socket; }
  socket = io(SOCKET_URL, { autoConnect: true, auth: { token }, withCredentials: true });
  return socket;
}
export function getSocket(): Socket | null { return socket; }
export function disconnectSocket() { socket?.disconnect(); socket = null; }
