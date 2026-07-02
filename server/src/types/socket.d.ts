import type { SocketUser } from '../realtime/socketAuth';

declare module 'socket.io' {
  interface SocketData {
    user: SocketUser;
  }
}

export {};
