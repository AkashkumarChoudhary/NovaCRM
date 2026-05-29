import { io, Socket } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL as string;
let socket: Socket | null = null;

export function connectSocket(token: string): Socket {
  if (socket) { socket.auth = { token }; if (!socket.connected) socket.connect(); return socket; }
  socket = io(SOCKET_URL, { autoConnect: true, auth: { token }, withCredentials: true });
  return socket;
}
export function getSocket(): Socket | null { return socket; }
export function disconnectSocket() { socket?.disconnect(); socket = null; }
