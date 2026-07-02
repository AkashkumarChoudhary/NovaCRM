import { createServer } from 'node:http';
import { createApp } from './app';
import { env } from './config/env';
import { initIO } from './realtime/io';
import { registerSocketHandlers } from './realtime/handlers';

const app = createApp();
const httpServer = createServer(app);
const io = initIO(httpServer);
registerSocketHandlers(io);

httpServer.listen(env.PORT, () => {
  console.log(`NovaCRM API + Socket.IO on http://localhost:${env.PORT}`);
});
