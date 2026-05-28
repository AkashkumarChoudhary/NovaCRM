# NovaCRM — Phase 2: Real-Time Features with Socket.IO

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development or superpowers:executing-plans. Complete Plan 01 first. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Add a JWT-authenticated Socket.IO layer that broadcasts domain events (`deal:updated`, `task:assigned`, `comment:new`, `user:online`) emitted from the service layer after successful DB writes, with presence tracking that works without Redis and a ready-to-enable Redis adapter.

**Architecture:** A single Socket.IO `Server` is created in `index.ts` and exposed via a `getIO()` accessor so services can emit without circular imports. Socket handshakes authenticate with the same access-token JWT. Each connected user joins a personal room `user:<id>` (for targeted events like `task:assigned`) and shares the global broadcast for entity events. Presence is an interface (memory default, Redis optional).

**Tech Stack:** socket.io 4, jsonwebtoken, (optional) @socket.io/redis-adapter + ioredis.

---

## Task 2.1: Socket.IO server singleton + accessor

**Files:**
- Create: `server/src/realtime/io.ts`
- Modify: `server/src/index.ts`

- [ ] **Step 1: Create `server/src/realtime/io.ts`**

```ts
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
```

- [ ] **Step 2: Wire into `server/src/index.ts`**

```ts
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
```

- [ ] **Step 3: Commit** (after handlers exist — Task 2.3). For now save the file.

---

## Task 2.2: Socket JWT authentication middleware

**Files:**
- Create: `server/src/realtime/socketAuth.ts`
- Test: `server/src/realtime/socketAuth.test.ts`

- [ ] **Step 1: Write failing test `socketAuth.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { resolveSocketUser } from './socketAuth';
import { signAccessToken } from '../lib/tokens';

describe('resolveSocketUser', () => {
  it('returns the user from a valid token', () => {
    const token = signAccessToken({ sub: 'u1', role: 'ADMIN' });
    const user = resolveSocketUser(token);
    expect(user).toEqual({ id: 'u1', role: 'ADMIN' });
  });
  it('returns null for a missing/invalid token', () => {
    expect(resolveSocketUser(undefined)).toBeNull();
    expect(resolveSocketUser('garbage')).toBeNull();
  });
});
```

- [ ] **Step 2: Run — expect FAIL.**

- [ ] **Step 3: Create `server/src/realtime/socketAuth.ts`**

```ts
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
```

- [ ] **Step 4: Run — expect PASS. Commit.**

```bash
cd server && npx vitest run src/realtime/socketAuth.test.ts
git add server/src/realtime/io.ts server/src/realtime/socketAuth.ts server/src/realtime/socketAuth.test.ts
git commit -m "feat(server): socket.io singleton + JWT handshake auth"
```

---

## Task 2.3: Presence + connection handlers

**Files:**
- Create: `server/src/realtime/presence.ts`, `server/src/realtime/handlers.ts`
- Test: `server/src/realtime/presence.test.ts`

- [ ] **Step 1: Write failing test `presence.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { presence } from './presence';

describe('presence (memory)', () => {
  it('tracks connect/disconnect with socket counts', async () => {
    await presence.connect('u1', 'socket-a');
    await presence.connect('u1', 'socket-b');
    expect(await presence.isOnline('u1')).toBe(true);
    await presence.disconnect('u1', 'socket-a');
    expect(await presence.isOnline('u1')).toBe(true); // still has socket-b
    const wentOffline = await presence.disconnect('u1', 'socket-b');
    expect(wentOffline).toBe(true);
    expect(await presence.isOnline('u1')).toBe(false);
  });
});
```

- [ ] **Step 2: Run — expect FAIL.**

- [ ] **Step 3: Create `server/src/realtime/presence.ts`**

```ts
export interface Presence {
  connect(userId: string, socketId: string): Promise<void>;
  /** returns true if this disconnect made the user fully offline */
  disconnect(userId: string, socketId: string): Promise<boolean>;
  isOnline(userId: string): Promise<boolean>;
  onlineUsers(): Promise<string[]>;
}

class MemoryPresence implements Presence {
  private map = new Map<string, Set<string>>();
  async connect(userId: string, socketId: string) {
    const set = this.map.get(userId) ?? new Set();
    set.add(socketId);
    this.map.set(userId, set);
  }
  async disconnect(userId: string, socketId: string) {
    const set = this.map.get(userId);
    if (!set) return false;
    set.delete(socketId);
    if (set.size === 0) { this.map.delete(userId); return true; }
    return false;
  }
  async isOnline(userId: string) { return this.map.has(userId); }
  async onlineUsers() { return [...this.map.keys()]; }
}

// A Redis-backed presence would use INCR/DECR on a per-user counter keyed by
// `presence:<userId>` and a SET of online users; swap here when REDIS_URL is set.
export const presence: Presence = new MemoryPresence();
```

- [ ] **Step 4: Run — expect PASS.**

- [ ] **Step 5: Create `server/src/realtime/handlers.ts`**

```ts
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
```

- [ ] **Step 6: Commit**

```bash
cd server && npx vitest run src/realtime/presence.test.ts
git add server/src/realtime/presence.ts server/src/realtime/presence.test.ts server/src/realtime/handlers.ts server/src/index.ts
git commit -m "feat(server): socket presence tracking + connection handlers"
```

---

## Task 2.4: Typed emit helpers

**Files:**
- Create: `server/src/realtime/events.ts`

- [ ] **Step 1: Create `server/src/realtime/events.ts`**

```ts
import { getIO } from './io';

/** Broadcast a deal change to everyone (clients reconcile their cache). */
export function emitDealUpdated(deal: unknown) {
  getIO()?.emit('deal:updated', deal);
}

/** Targeted notification to the assignee's personal room. */
export function emitTaskAssigned(assignedToId: string, task: unknown) {
  getIO()?.to(`user:${assignedToId}`).emit('task:assigned', task);
}

/** Broadcast a new comment so open threads for the same entity update live. */
export function emitCommentNew(comment: { entityType: string; entityId: string } & Record<string, unknown>) {
  getIO()?.emit('comment:new', comment);
}
```

> All helpers no-op when `getIO()` is null (i.e., in unit tests), so service tests need no socket mock.

- [ ] **Step 2: Commit**

```bash
git add server/src/realtime/events.ts
git commit -m "feat(server): typed socket emit helpers"
```

---

## Task 2.5: Wire emits into the service layer

**Files:**
- Modify: `server/src/modules/deals/deals.service.ts`, `server/src/modules/tasks/tasks.service.ts`, `server/src/modules/comments/comments.service.ts`
- Test: `server/src/modules/deals/deals.service.test.ts` (extend — emits are no-ops in tests, so just assert no throw)

- [ ] **Step 1: Deals — emit after `create`, `update`, `moveStage`**

In `deals.service.ts`, add the import at top:
```ts
import { emitDealUpdated } from '../../realtime/events';
```
Then after the activity log in each of `create`, `update`, and `moveStage`, before `return`, add:
```ts
emitDealUpdated(deal);   // in create  (variable is `deal`)
```
```ts
emitDealUpdated(updated); // in update and moveStage (variable is `updated`)
```

- [ ] **Step 2: Tasks — emit on assignment in `create` and `update`**

In `tasks.service.ts`, add import:
```ts
import { emitTaskAssigned } from '../../realtime/events';
```
In `create`, after the activity log:
```ts
emitTaskAssigned(task.assignedToId, task);
```
In `update`, after computing `action`, when the task was (re)assigned:
```ts
if (action === 'assigned') emitTaskAssigned(updated.assignedToId, updated);
```

- [ ] **Step 3: Comments — emit on `create`**

In `comments.service.ts`, add import:
```ts
import { emitCommentNew } from '../../realtime/events';
```
Change `create` to capture and emit:
```ts
async create(userId: string, input: CreateCommentInput) {
  const comment = await prisma.comment.create({
    data: { userId, entityType: input.entityType, entityId: input.entityId, body: input.body },
    include: { user: { select: { id: true, fullName: true, avatarUrl: true } } },
  });
  emitCommentNew({ ...comment, entityType: comment.entityType, entityId: comment.entityId });
  return comment;
}
```
(Make the method `async` — update the controller call site is already `await`-compatible.)

- [ ] **Step 4: Run the affected service tests — expect still PASS** (emits no-op without `getIO`)

Run: `cd server && npx vitest run src/modules/deals src/modules/tasks src/modules/comments`
Expected: PASS.

- [ ] **Step 5: Manual real-time smoke test**

Run the server (`npm run dev`), then in two browser tabs or with a quick node script using `socket.io-client`, connect with `auth: { token }`, move a deal stage via the API, and confirm a `deal:updated` event arrives. (Full client integration is Plan 05.)

- [ ] **Step 6: Commit**

```bash
git add server/src/modules/deals/deals.service.ts server/src/modules/tasks/tasks.service.ts server/src/modules/comments/comments.service.ts
git commit -m "feat(server): emit socket events from deal/task/comment services"
```

---

## Task 2.6: (Optional) Redis adapter — ready but inert

**Files:**
- Modify: `server/src/realtime/io.ts`

- [ ] **Step 1: Add an optional adapter hookup in `initIO`** (guarded so missing deps never crash)

```ts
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
      io.adapter(createAdapter(pub, sub));
      console.log('[socket.io] Redis adapter enabled');
    } catch (e) {
      console.warn('[socket.io] Redis adapter unavailable, using in-memory adapter');
    }
  }
  return io;
}

export function getIO(): IOServer | null { return io; }
```

- [ ] **Step 2: Commit**

```bash
git add server/src/realtime/io.ts
git commit -m "feat(server): optional socket.io redis adapter (inert without REDIS_URL)"
```

---

## Phase 2 Self-Review

- ✅ Socket.IO integrated and JWT-authenticated at handshake (2.1, 2.2).
- ✅ `deal:updated`, `task:assigned` (targeted), `comment:new`, `user:online` emitted from services after DB writes (2.4, 2.5).
- ✅ Presence tracked with multi-socket counting; offline only when last socket drops (2.3).
- ✅ Redis adapter present but inert without `REDIS_URL` (2.6) — matches "optional but code ready".
