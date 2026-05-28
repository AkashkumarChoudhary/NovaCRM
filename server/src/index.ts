import { createServer } from 'node:http';
import { createApp } from './app';
import { env } from './config/env';

const app = createApp();
const httpServer = createServer(app);
// Socket.IO is attached here in Phase 2 (Plan 02).
httpServer.listen(env.PORT, () => {
  console.log(`NovaCRM API listening on http://localhost:${env.PORT}`);
});
