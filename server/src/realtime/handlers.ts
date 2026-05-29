import type { Server as IOServer } from 'socket.io';
import { socketAuthMiddleware } from './socketAuth';
import { presence } from './presence';

export function registerSocketHandlers(io: IOServer) {
  io.use(socketAuthMiddleware);

  io.on('connection', async (socket) => {
    const user = socket.data.user as { id: string; role: string };
    socket.join(`user:${user.id}`); // personal room for targeted events
    await presence.connect(user.id, socket.id);
    io.emit('user:online', { userId: user.id, online: true });

    // client can ask who's online
    socket.on('presence:list', async () => {
      socket.emit('presence:list', await presence.onlineUsers());
    });

    socket.on('disconnect', async () => {
      const wentOffline = await presence.disconnect(user.id, socket.id);
      if (wentOffline) io.emit('user:online', { userId: user.id, online: false });
    });
  });
}
