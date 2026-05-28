# NovaCRM — Phase 1: Database & Backend Foundation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax. Read `2026-05-29-novacrm-00-overview.md` first for conventions, env, and local setup.

**Goal:** Stand up the Express + Prisma + PostgreSQL backend with JWT auth, RBAC, validated CRUD for all entities, activity logging, reports, and file upload — fully tested.

**Architecture:** Thin controllers → service layer (business logic, RBAC scoping, activity logging) → Prisma. Zod validates requests in middleware. A global error handler normalizes errors. Refresh-token blacklisting uses a swappable store (memory by default, Redis if `REDIS_URL` set).

**Tech Stack:** TypeScript, Express 4, Prisma 5, PostgreSQL 16, Zod, bcrypt, jsonwebtoken, Vitest + Supertest.

---

## Task 1.1: Initialize the server project

**Files:**
- Create: `server/package.json`, `server/tsconfig.json`, `server/vitest.config.ts`, `server/.gitignore`

- [ ] **Step 1: Create `server/package.json`**

```json
{
  "name": "novacrm-server",
  "version": "1.0.0",
  "private": true,
  "type": "commonjs",
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "build": "tsc -p tsconfig.json",
    "start": "node dist/index.js",
    "seed": "tsx prisma/seed.ts",
    "prisma:migrate": "prisma migrate dev",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "prisma": { "seed": "tsx prisma/seed.ts" },
  "dependencies": {
    "@prisma/client": "^5.22.0",
    "bcryptjs": "^2.4.3",
    "cookie-parser": "^1.4.7",
    "cors": "^2.8.5",
    "dotenv": "^16.4.5",
    "express": "^4.21.1",
    "jsonwebtoken": "^9.0.2",
    "multer": "^1.4.5-lts.1",
    "socket.io": "^4.8.1",
    "zod": "^3.23.8"
  },
  "optionalDependencies": {
    "ioredis": "^5.4.1"
  },
  "devDependencies": {
    "@types/bcryptjs": "^2.4.6",
    "@types/cookie-parser": "^1.4.7",
    "@types/cors": "^2.8.17",
    "@types/express": "^4.17.21",
    "@types/jsonwebtoken": "^9.0.7",
    "@types/multer": "^1.4.12",
    "@types/node": "^20.16.0",
    "@types/supertest": "^6.0.2",
    "prisma": "^5.22.0",
    "supertest": "^7.0.0",
    "tsx": "^4.19.2",
    "typescript": "^5.6.3",
    "vitest": "^2.1.4"
  }
}
```

- [ ] **Step 2: Create `server/tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "CommonJS",
    "moduleResolution": "Node",
    "outDir": "dist",
    "rootDir": "src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "sourceMap": true,
    "declaration": false
  },
  "include": ["src"],
  "exclude": ["node_modules", "dist"]
}
```

- [ ] **Step 3: Create `server/vitest.config.ts`**

```ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    setupFiles: ['src/test/setup.ts'],
    fileParallelism: false, // shared test DB — run serially
    hookTimeout: 30000,
    testTimeout: 30000,
  },
});
```

- [ ] **Step 4: Create `server/.gitignore`**

```gitignore
node_modules
dist
.env
.env.test
uploads/*
!uploads/.gitkeep
```

- [ ] **Step 5: Install dependencies**

Run: `cd server && npm install`
Expected: dependencies install; `node_modules` present. `ioredis` is optional — fine if it warns.

- [ ] **Step 6: Commit**

```bash
git add server/package.json server/tsconfig.json server/vitest.config.ts server/.gitignore
git commit -m "chore(server): initialize project scaffolding"
```

---

## Task 1.2: Environment config + Prisma client singleton

**Files:**
- Create: `server/src/config/env.ts`, `server/src/config/prisma.ts`, `server/.env.example`, `server/.env`, `server/uploads/.gitkeep`

- [ ] **Step 1: Create `server/.env.example` and copy to `.env`**

Content of `.env.example` is in the overview doc ("server/.env.example"). Then:
Run: `cd server && cp .env.example .env && touch uploads/.gitkeep`

- [ ] **Step 2: Create `server/src/config/env.ts`**

```ts
import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().min(1),
  JWT_ACCESS_SECRET: z.string().min(8),
  JWT_REFRESH_SECRET: z.string().min(8),
  ACCESS_TOKEN_TTL: z.string().default('15m'),
  REFRESH_TOKEN_TTL: z.string().default('7d'),
  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
  REDIS_URL: z.string().optional().default(''),
  UPLOAD_DIR: z.string().default('uploads'),
});

export const env = schema.parse(process.env);
export type Env = typeof env;
```

- [ ] **Step 3: Create `server/src/config/prisma.ts`**

```ts
import { PrismaClient } from '@prisma/client';

export const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
});
```

- [ ] **Step 4: Commit**

```bash
git add server/src/config server/.env.example server/uploads/.gitkeep
git commit -m "feat(server): env validation and prisma client singleton"
```

---

## Task 1.3: Prisma schema — models, enums, relations, indexes

**Files:**
- Create: `server/prisma/schema.prisma`

- [ ] **Step 1: Create `server/prisma/schema.prisma`**

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider   = "postgresql"
  url        = env("DATABASE_URL")
  extensions = [uuidOssp(map: "uuid-ossp"), pgcrypto]
}

enum Role {
  ADMIN
  MANAGER
  SALES_REP
}

enum ContactStatus {
  LEAD
  ACTIVE
  INACTIVE
  CUSTOMER
}

enum TaskPriority {
  LOW
  MEDIUM
  HIGH
}

enum TaskStatus {
  PENDING
  IN_PROGRESS
  COMPLETED
  CANCELLED
}

model User {
  id           String   @id @default(uuid()) @db.Uuid
  email        String   @unique
  passwordHash String
  fullName     String
  avatarUrl    String?
  role         Role     @default(SALES_REP)
  isActive     Boolean  @default(true)
  managerId    String?  @db.Uuid
  manager      User?    @relation("TeamManager", fields: [managerId], references: [id], onDelete: SetNull)
  reports      User[]   @relation("TeamManager")
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  companies     Company[]
  contacts      Contact[]
  deals         Deal[]
  tasksAssigned Task[]        @relation("TaskAssignee")
  tasksCreated  Task[]        @relation("TaskCreator")
  activityLogs  ActivityLog[]
  comments      Comment[]

  @@index([role])
  @@index([managerId])
}

model Company {
  id           String   @id @default(uuid()) @db.Uuid
  name         String
  website      String?
  industry     String?
  size         String?
  address      Json     @default("{}")
  ownerId      String   @db.Uuid
  owner        User     @relation(fields: [ownerId], references: [id])
  customFields Json     @default("{}")
  deletedAt    DateTime?
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  contacts Contact[]
  deals    Deal[]

  @@index([ownerId])
  @@index([name])
}

model Contact {
  id           String        @id @default(uuid()) @db.Uuid
  firstName    String
  lastName     String
  email        String?
  phone        String?
  jobTitle     String?
  companyId    String?       @db.Uuid
  company      Company?      @relation(fields: [companyId], references: [id], onDelete: SetNull)
  ownerId      String        @db.Uuid
  owner        User          @relation(fields: [ownerId], references: [id])
  leadSource   String?
  status       ContactStatus @default(LEAD)
  customFields Json          @default("{}")
  notes        String?
  deletedAt    DateTime?
  createdAt    DateTime      @default(now())
  updatedAt    DateTime      @updatedAt

  deals Deal[]
  tasks Task[] @relation("ContactTasks")

  // `searchVector` is added as a generated tsvector column + GIN index in a
  // raw-SQL migration (Task 1.4). Prisma sees it as Unsupported so it never
  // tries to write it.
  searchVector Unsupported("tsvector")?

  @@index([ownerId])
  @@index([companyId])
  @@index([status])
}

model PipelineStage {
  id         String   @id @default(uuid()) @db.Uuid
  name       String
  orderIndex Int
  color      String?
  createdAt  DateTime @default(now())

  deals Deal[]

  @@index([orderIndex])
}

model Deal {
  id              String        @id @default(uuid()) @db.Uuid
  title           String
  value           Decimal       @default(0) @db.Decimal(14, 2)
  currency        String        @default("USD")
  pipelineStageId String        @db.Uuid
  pipelineStage   PipelineStage @relation(fields: [pipelineStageId], references: [id])
  contactId       String?       @db.Uuid
  contact         Contact?      @relation(fields: [contactId], references: [id], onDelete: SetNull)
  companyId       String?       @db.Uuid
  company         Company?      @relation(fields: [companyId], references: [id], onDelete: SetNull)
  ownerId         String        @db.Uuid
  owner           User          @relation(fields: [ownerId], references: [id])
  expectedCloseDate DateTime?
  probability     Int           @default(0)
  customFields    Json          @default("{}")
  deletedAt       DateTime?
  createdAt       DateTime      @default(now())
  updatedAt       DateTime      @updatedAt

  tasks Task[] @relation("DealTasks")

  @@index([pipelineStageId])
  @@index([ownerId])
  @@index([companyId])
}

model Task {
  id               String       @id @default(uuid()) @db.Uuid
  title            String
  description      String?
  dueDate          DateTime?
  priority         TaskPriority @default(MEDIUM)
  status           TaskStatus   @default(PENDING)
  assignedToId     String       @db.Uuid
  assignedTo       User         @relation("TaskAssignee", fields: [assignedToId], references: [id])
  relatedContactId String?      @db.Uuid
  relatedContact   Contact?     @relation("ContactTasks", fields: [relatedContactId], references: [id], onDelete: SetNull)
  relatedDealId    String?      @db.Uuid
  relatedDeal      Deal?        @relation("DealTasks", fields: [relatedDealId], references: [id], onDelete: SetNull)
  createdById      String       @db.Uuid
  createdBy        User         @relation("TaskCreator", fields: [createdById], references: [id])
  completedAt      DateTime?
  deletedAt        DateTime?
  createdAt        DateTime     @default(now())
  updatedAt        DateTime     @updatedAt

  @@index([assignedToId])
  @@index([status])
  @@index([dueDate])
}

model ActivityLog {
  id         String   @id @default(uuid()) @db.Uuid
  userId     String   @db.Uuid
  user       User     @relation(fields: [userId], references: [id])
  entityType String
  entityId   String   @db.Uuid
  action     String
  changes    Json     @default("{}")
  createdAt  DateTime @default(now())

  @@index([entityType, entityId])
  @@index([createdAt])
}

model Comment {
  id         String   @id @default(uuid()) @db.Uuid
  userId     String   @db.Uuid
  user       User     @relation(fields: [userId], references: [id])
  entityType String
  entityId   String   @db.Uuid
  body       String
  createdAt  DateTime @default(now())

  @@index([entityType, entityId])
}

model Setting {
  key       String   @id
  value     Json     @default("{}")
  updatedAt DateTime @updatedAt
}
```

> Note: `Setting` (key/value JSONB) backs the custom-fields admin config in Phase 5. `deletedAt` columns implement soft delete for Contact/Company/Deal/Task.

- [ ] **Step 2: Generate the client (validates schema parses)**

Run: `cd server && npx prisma generate`
Expected: "Generated Prisma Client" success message.

- [ ] **Step 3: Commit**

```bash
git add server/prisma/schema.prisma
git commit -m "feat(server): prisma schema with all CRM models"
```

---

## Task 1.4: Initial migration + tsvector generated column & GIN index

**Files:**
- Create migration via CLI, then edit the generated SQL to add the tsvector column.

- [ ] **Step 1: Create the baseline migration without applying**

Run: `cd server && npx prisma migrate dev --name init --create-only`
Expected: a folder `prisma/migrations/<timestamp>_init/migration.sql` is created (not yet applied).

- [ ] **Step 2: Append the generated tsvector column + GIN index to that `migration.sql`**

Open the new `migration.sql` and append at the end:

```sql
-- Full-text search column for Contact (firstName, lastName, email + company name).
-- Company name can't be referenced in a STORED generated column (cross-table),
-- so we generate from the contact's own fields and keep it fresh with a trigger
-- that also folds in the related company name.
ALTER TABLE "Contact"
  ADD COLUMN IF NOT EXISTS "searchVector" tsvector;

CREATE OR REPLACE FUNCTION contact_search_vector(p_first text, p_last text, p_email text, p_company_id uuid)
RETURNS tsvector LANGUAGE sql STABLE AS $$
  SELECT
    setweight(to_tsvector('simple', coalesce(p_first, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(p_last, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(p_email, '')), 'B') ||
    setweight(to_tsvector('simple',
      coalesce((SELECT "name" FROM "Company" WHERE "id" = p_company_id), '')), 'C');
$$;

CREATE OR REPLACE FUNCTION contact_search_trigger() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW."searchVector" := contact_search_vector(NEW."firstName", NEW."lastName", NEW."email", NEW."companyId");
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS contact_search_update ON "Contact";
CREATE TRIGGER contact_search_update
  BEFORE INSERT OR UPDATE OF "firstName", "lastName", "email", "companyId" ON "Contact"
  FOR EACH ROW EXECUTE FUNCTION contact_search_trigger();

CREATE INDEX IF NOT EXISTS contact_search_idx ON "Contact" USING GIN ("searchVector");
```

> A trigger is used (not a Prisma-managed STORED generated column) precisely because the search text spans the related Company table. Contact create/update via Prisma never touches `searchVector`; the trigger populates it.

- [ ] **Step 3: Apply the migration**

Run: `cd server && npx prisma migrate dev`
Expected: migration applies cleanly; "Database is now in sync".

- [ ] **Step 4: Verify the index exists**

Run: `cd server && psql "$DATABASE_URL" -c "\di contact_search_idx"`
Expected: one row listing `contact_search_idx` as a gin index on `Contact`.

- [ ] **Step 5: Commit**

```bash
git add server/prisma/migrations
git commit -m "feat(server): init migration with contact tsvector + GIN index"
```

---

## Task 1.5: Test harness (setup + factories)

**Files:**
- Create: `server/.env.test`, `server/src/test/setup.ts`, `server/src/test/factories.ts`

- [ ] **Step 1: Create the test database and `server/.env.test`**

Run:
```bash
sudo -u postgres psql -c "CREATE DATABASE novacrm_test OWNER nova;"
sudo -u postgres psql -d novacrm_test -c "CREATE EXTENSION IF NOT EXISTS \"uuid-ossp\"; CREATE EXTENSION IF NOT EXISTS pgcrypto;"
```
Create `server/.env.test` (same keys as `.env` but):
```dotenv
NODE_ENV=test
DATABASE_URL=postgresql://nova:nova@localhost:5432/novacrm_test?schema=public
JWT_ACCESS_SECRET=test-access-secret
JWT_REFRESH_SECRET=test-refresh-secret
REDIS_URL=
```

- [ ] **Step 2: Create `server/src/test/setup.ts`**

```ts
import { beforeAll, beforeEach } from 'vitest';
import * as dotenv from 'dotenv';
import { execSync } from 'node:child_process';

dotenv.config({ path: '.env.test', override: true });

import { prisma } from '../config/prisma';

beforeAll(() => {
  // Apply migrations to the test DB once.
  execSync('npx prisma migrate deploy', {
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL: process.env.DATABASE_URL },
  });
});

beforeEach(async () => {
  // Truncate all data between tests, keeping schema + triggers.
  await prisma.$executeRawUnsafe(`
    TRUNCATE TABLE "Comment","ActivityLog","Task","Deal","Contact","Company","PipelineStage","Setting","User"
    RESTART IDENTITY CASCADE;
  `);
});
```

- [ ] **Step 3: Create `server/src/test/factories.ts`**

```ts
import { prisma } from '../config/prisma';
import { hashPassword } from '../lib/password';
import type { Role } from '@prisma/client';

let seq = 0;
const uniq = () => `${Date.now()}-${seq++}`;

export async function makeUser(overrides: Partial<{
  email: string; fullName: string; role: Role; password: string; isActive: boolean; managerId: string | null;
}> = {}) {
  const password = overrides.password ?? 'Passw0rd!';
  return prisma.user.create({
    data: {
      email: overrides.email ?? `user-${uniq()}@test.dev`,
      fullName: overrides.fullName ?? 'Test User',
      role: overrides.role ?? 'SALES_REP',
      isActive: overrides.isActive ?? true,
      managerId: overrides.managerId ?? null,
      passwordHash: await hashPassword(password),
    },
  });
}

export async function makeStage(name = 'Lead', orderIndex = 0) {
  return prisma.pipelineStage.create({ data: { name, orderIndex } });
}
```

- [ ] **Step 4: Commit** (factories reference `hashPassword`, created next task — commit together with 1.6 if desired, or just save now)

```bash
git add server/.env.test server/src/test
git commit -m "test(server): vitest setup, db reset, and factories"
```

---

## Task 1.6: Core libs — ApiError, password, tokens

**Files:**
- Create: `server/src/lib/ApiError.ts`, `server/src/lib/password.ts`, `server/src/lib/tokens.ts`
- Test: `server/src/lib/tokens.test.ts`, `server/src/lib/password.test.ts`

- [ ] **Step 1: Write failing tests `server/src/lib/password.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { hashPassword, verifyPassword } from './password';

describe('password', () => {
  it('hashes and verifies a correct password', async () => {
    const hash = await hashPassword('s3cret!');
    expect(hash).not.toBe('s3cret!');
    expect(await verifyPassword('s3cret!', hash)).toBe(true);
  });
  it('rejects a wrong password', async () => {
    const hash = await hashPassword('s3cret!');
    expect(await verifyPassword('nope', hash)).toBe(false);
  });
});
```

- [ ] **Step 2: Write failing tests `server/src/lib/tokens.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { signAccessToken, signRefreshToken, verifyAccessToken, verifyRefreshToken } from './tokens';

describe('tokens', () => {
  const payload = { sub: 'user-1', role: 'ADMIN' as const };
  it('signs and verifies an access token', () => {
    const t = signAccessToken(payload);
    const decoded = verifyAccessToken(t);
    expect(decoded.sub).toBe('user-1');
    expect(decoded.role).toBe('ADMIN');
  });
  it('refresh token carries a jti', () => {
    const { token, jti } = signRefreshToken(payload);
    const decoded = verifyRefreshToken(token);
    expect(decoded.jti).toBe(jti);
    expect(decoded.sub).toBe('user-1');
  });
  it('access secret cannot verify a refresh token', () => {
    const { token } = signRefreshToken(payload);
    expect(() => verifyAccessToken(token)).toThrow();
  });
});
```

- [ ] **Step 3: Run tests — expect FAIL** (modules not defined)

Run: `cd server && npx vitest run src/lib`
Expected: FAIL — cannot find `./password` / `./tokens`.

- [ ] **Step 4: Create `server/src/lib/ApiError.ts`**

```ts
export class ApiError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public code = 'ERROR',
    public details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
  static badRequest(msg: string, details?: unknown) { return new ApiError(400, msg, 'BAD_REQUEST', details); }
  static unauthorized(msg = 'Unauthorized') { return new ApiError(401, msg, 'UNAUTHORIZED'); }
  static forbidden(msg = 'Forbidden') { return new ApiError(403, msg, 'FORBIDDEN'); }
  static notFound(msg = 'Not found') { return new ApiError(404, msg, 'NOT_FOUND'); }
  static conflict(msg: string) { return new ApiError(409, msg, 'CONFLICT'); }
}
```

- [ ] **Step 5: Create `server/src/lib/password.ts`**

```ts
import bcrypt from 'bcryptjs';

const ROUNDS = 10;
export const hashPassword = (plain: string) => bcrypt.hash(plain, ROUNDS);
export const verifyPassword = (plain: string, hash: string) => bcrypt.compare(plain, hash);
```

- [ ] **Step 6: Create `server/src/lib/tokens.ts`**

```ts
import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import { env } from '../config/env';
import type { Role } from '@prisma/client';

export interface TokenPayload { sub: string; role: Role }
export interface AccessClaims extends TokenPayload { iat: number; exp: number }
export interface RefreshClaims extends TokenPayload { jti: string; iat: number; exp: number }

export function signAccessToken(payload: TokenPayload): string {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, { expiresIn: env.ACCESS_TOKEN_TTL });
}

export function signRefreshToken(payload: TokenPayload): { token: string; jti: string } {
  const jti = randomUUID();
  const token = jwt.sign({ ...payload, jti }, env.JWT_REFRESH_SECRET, { expiresIn: env.REFRESH_TOKEN_TTL });
  return { token, jti };
}

export function verifyAccessToken(token: string): AccessClaims {
  return jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessClaims;
}

export function verifyRefreshToken(token: string): RefreshClaims {
  return jwt.verify(token, env.JWT_REFRESH_SECRET) as RefreshClaims;
}
```

- [ ] **Step 7: Run tests — expect PASS**

Run: `cd server && npx vitest run src/lib`
Expected: all tests PASS.

- [ ] **Step 8: Commit**

```bash
git add server/src/lib/ApiError.ts server/src/lib/password.ts server/src/lib/tokens.ts server/src/lib/*.test.ts
git commit -m "feat(server): ApiError, bcrypt password, and JWT token helpers"
```

---

## Task 1.7: Refresh-token store (memory | redis)

**Files:**
- Create: `server/src/lib/tokenStore.ts`
- Test: `server/src/lib/tokenStore.test.ts`

- [ ] **Step 1: Write failing test `server/src/lib/tokenStore.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { tokenStore } from './tokenStore';

describe('tokenStore (memory)', () => {
  it('records a jti as valid then revokes it', async () => {
    await tokenStore.add('jti-1', 1000);
    expect(await tokenStore.isRevoked('jti-1')).toBe(false);
    await tokenStore.revoke('jti-1');
    expect(await tokenStore.isRevoked('jti-1')).toBe(true);
  });
  it('unknown jti is treated as revoked', async () => {
    expect(await tokenStore.isRevoked('never-issued')).toBe(true);
  });
});
```

- [ ] **Step 2: Run — expect FAIL**

Run: `cd server && npx vitest run src/lib/tokenStore.test.ts`
Expected: FAIL — cannot find `./tokenStore`.

- [ ] **Step 3: Create `server/src/lib/tokenStore.ts`**

```ts
import { env } from '../config/env';

export interface TokenStore {
  add(jti: string, ttlSeconds: number): Promise<void>;
  revoke(jti: string): Promise<void>;
  isRevoked(jti: string): Promise<boolean>;
}

// In-memory implementation (default, no Redis required).
class MemoryTokenStore implements TokenStore {
  private active = new Map<string, number>(); // jti -> expiry epoch ms
  async add(jti: string, ttlSeconds: number) { this.active.set(jti, Date.now() + ttlSeconds * 1000); }
  async revoke(jti: string) { this.active.delete(jti); }
  async isRevoked(jti: string) {
    const exp = this.active.get(jti);
    if (!exp) return true;            // unknown or already revoked
    if (exp < Date.now()) { this.active.delete(jti); return true; }
    return false;
  }
}

// Redis implementation — used only if REDIS_URL is set and ioredis loads.
class RedisTokenStore implements TokenStore {
  private redis: any;
  constructor(url: string) {
    // require lazily so a missing optional dep never crashes memory-mode
    const Redis = require('ioredis');
    this.redis = new Redis(url);
  }
  private key(jti: string) { return `refresh:${jti}`; }
  async add(jti: string, ttlSeconds: number) { await this.redis.set(this.key(jti), '1', 'EX', ttlSeconds); }
  async revoke(jti: string) { await this.redis.del(this.key(jti)); }
  async isRevoked(jti: string) { return (await this.redis.exists(this.key(jti))) === 0; }
}

function build(): TokenStore {
  if (env.REDIS_URL) {
    try { return new RedisTokenStore(env.REDIS_URL); }
    catch { console.warn('[tokenStore] Redis unavailable, falling back to memory'); }
  }
  return new MemoryTokenStore();
}

export const tokenStore: TokenStore = build();
```

- [ ] **Step 4: Run — expect PASS**

Run: `cd server && npx vitest run src/lib/tokenStore.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add server/src/lib/tokenStore.ts server/src/lib/tokenStore.test.ts
git commit -m "feat(server): swappable refresh-token store (memory default, redis optional)"
```

---

## Task 1.8: Validation, error handler, and auth middleware

**Files:**
- Create: `server/src/middleware/validate.ts`, `server/src/middleware/errorHandler.ts`, `server/src/middleware/authenticate.ts`, `server/src/middleware/authorize.ts`
- Create: `server/src/types/express.d.ts`

- [ ] **Step 1: Create `server/src/types/express.d.ts` (augment Request with `user`)**

```ts
import type { Role } from '@prisma/client';

declare global {
  namespace Express {
    interface Request {
      user?: { id: string; role: Role };
    }
  }
}
export {};
```

Ensure `tsconfig.json` picks it up — it's under `src`, already included.

- [ ] **Step 2: Create `server/src/middleware/validate.ts`**

```ts
import { RequestHandler } from 'express';
import { ZodSchema } from 'zod';
import { ApiError } from '../lib/ApiError';

type Schemas = { body?: ZodSchema; query?: ZodSchema; params?: ZodSchema };

export const validate = (schemas: Schemas): RequestHandler => (req, _res, next) => {
  try {
    if (schemas.params) req.params = schemas.params.parse(req.params) as any;
    if (schemas.query) req.query = schemas.query.parse(req.query) as any;
    if (schemas.body) req.body = schemas.body.parse(req.body);
    next();
  } catch (err: any) {
    if (err?.issues) return next(ApiError.badRequest('Validation failed', err.issues));
    next(err);
  }
};
```

- [ ] **Step 3: Create `server/src/middleware/errorHandler.ts`**

```ts
import { ErrorRequestHandler } from 'express';
import { ApiError } from '../lib/ApiError';

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      error: { message: err.message, code: err.code, details: err.details ?? undefined },
    });
  }
  // Prisma not-found / unique violations get friendly mapping
  if (err?.code === 'P2025') return res.status(404).json({ error: { message: 'Not found', code: 'NOT_FOUND' } });
  if (err?.code === 'P2002') return res.status(409).json({ error: { message: 'Duplicate value', code: 'CONFLICT' } });
  console.error('[unhandled]', err);
  return res.status(500).json({ error: { message: 'Internal server error', code: 'INTERNAL' } });
};
```

- [ ] **Step 4: Create `server/src/middleware/authenticate.ts`**

```ts
import { RequestHandler } from 'express';
import { verifyAccessToken } from '../lib/tokens';
import { ApiError } from '../lib/ApiError';

export const authenticate: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;
  const bearer = header?.startsWith('Bearer ') ? header.slice(7) : undefined;
  const token = bearer ?? (req.cookies?.accessToken as string | undefined);
  if (!token) return next(ApiError.unauthorized('Missing access token'));
  try {
    const claims = verifyAccessToken(token);
    req.user = { id: claims.sub, role: claims.role };
    next();
  } catch {
    next(ApiError.unauthorized('Invalid or expired access token'));
  }
};
```

- [ ] **Step 5: Create `server/src/middleware/authorize.ts`**

```ts
import { RequestHandler } from 'express';
import type { Role } from '@prisma/client';
import { ApiError } from '../lib/ApiError';

export const authorize = (...roles: Role[]): RequestHandler => (req, _res, next) => {
  if (!req.user) return next(ApiError.unauthorized());
  if (roles.length && !roles.includes(req.user.role)) return next(ApiError.forbidden());
  next();
};
```

- [ ] **Step 6: Commit**

```bash
git add server/src/middleware server/src/types/express.d.ts
git commit -m "feat(server): validate, errorHandler, authenticate, authorize middleware"
```

---

## Task 1.9: RBAC scoping helper

**Files:**
- Create: `server/src/lib/scope.ts`
- Test: `server/src/lib/scope.test.ts`

- [ ] **Step 1: Write failing test `server/src/lib/scope.test.ts`**

```ts
import { describe, it, expect, beforeEach } from 'vitest';
import { makeUser } from '../test/factories';
import { ownerScopeWhere } from './scope';

describe('ownerScopeWhere', () => {
  it('ADMIN gets an empty filter (all records)', async () => {
    const admin = await makeUser({ role: 'ADMIN' });
    expect(await ownerScopeWhere({ id: admin.id, role: 'ADMIN' })).toEqual({});
  });
  it('SALES_REP is restricted to own ownerId', async () => {
    const rep = await makeUser({ role: 'SALES_REP' });
    expect(await ownerScopeWhere({ id: rep.id, role: 'SALES_REP' })).toEqual({ ownerId: { in: [rep.id] } });
  });
  it('MANAGER sees self plus direct reports', async () => {
    const mgr = await makeUser({ role: 'MANAGER' });
    const rep = await makeUser({ role: 'SALES_REP', managerId: mgr.id });
    const scope = await ownerScopeWhere({ id: mgr.id, role: 'MANAGER' });
    expect(scope.ownerId!.in).toEqual(expect.arrayContaining([mgr.id, rep.id]));
    expect(scope.ownerId!.in).toHaveLength(2);
  });
});
```

- [ ] **Step 2: Run — expect FAIL**

Run: `cd server && npx vitest run src/lib/scope.test.ts`
Expected: FAIL — cannot find `./scope`.

- [ ] **Step 3: Create `server/src/lib/scope.ts`**

```ts
import type { Role } from '@prisma/client';
import { prisma } from '../config/prisma';

export interface AuthUser { id: string; role: Role }

/** Returns a Prisma `where` fragment scoping owner-based records by RBAC. */
export async function ownerScopeWhere(user: AuthUser): Promise<{ ownerId?: { in: string[] } }> {
  if (user.role === 'ADMIN') return {};
  if (user.role === 'SALES_REP') return { ownerId: { in: [user.id] } };
  // MANAGER: self + direct reports
  const reports = await prisma.user.findMany({ where: { managerId: user.id }, select: { id: true } });
  return { ownerId: { in: [user.id, ...reports.map((r) => r.id)] } };
}

/** Throws 403 unless the record's ownerId is within the user's scope. */
export async function assertCanAccessOwned(user: AuthUser, ownerId: string): Promise<void> {
  const scope = await ownerScopeWhere(user);
  if (!scope.ownerId) return; // ADMIN
  if (!scope.ownerId.in.includes(ownerId)) {
    const { ApiError } = await import('./ApiError');
    throw ApiError.forbidden('You do not have access to this record');
  }
}
```

- [ ] **Step 4: Run — expect PASS**

Run: `cd server && npx vitest run src/lib/scope.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add server/src/lib/scope.ts server/src/lib/scope.test.ts
git commit -m "feat(server): RBAC ownership scoping helper"
```

---

## Task 1.10: Activity service

**Files:**
- Create: `server/src/modules/activity/activity.service.ts`
- Test: `server/src/modules/activity/activity.service.test.ts`

- [ ] **Step 1: Write failing test**

```ts
import { describe, it, expect } from 'vitest';
import { makeUser } from '../../test/factories';
import { activityService } from './activity.service';
import { prisma } from '../../config/prisma';

describe('activityService.log', () => {
  it('writes an activity row', async () => {
    const user = await makeUser();
    const entityId = (await makeUser()).id; // any uuid
    await activityService.log({
      userId: user.id, entityType: 'contact', entityId, action: 'created', changes: { name: 'X' },
    });
    const rows = await prisma.activityLog.findMany({ where: { entityType: 'contact', entityId } });
    expect(rows).toHaveLength(1);
    expect(rows[0].action).toBe('created');
  });
});
```

- [ ] **Step 2: Run — expect FAIL**, then create `server/src/modules/activity/activity.service.ts`:

```ts
import { prisma } from '../../config/prisma';
import { Prisma } from '@prisma/client';

export interface LogInput {
  userId: string; entityType: string; entityId: string; action: string;
  changes?: Prisma.InputJsonValue;
}

export const activityService = {
  log(input: LogInput) {
    return prisma.activityLog.create({
      data: {
        userId: input.userId,
        entityType: input.entityType,
        entityId: input.entityId,
        action: input.action,
        changes: input.changes ?? {},
      },
    });
  },
  listByEntity(entityType: string, entityId: string) {
    return prisma.activityLog.findMany({
      where: { entityType, entityId },
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { id: true, fullName: true, avatarUrl: true } } },
    });
  },
};
```

- [ ] **Step 3: Run — expect PASS. Commit.**

```bash
git add server/src/modules/activity/activity.service.ts server/src/modules/activity/activity.service.test.ts
git commit -m "feat(server): activity service for audit logging"
```

---

## Task 1.11: Auth service + schemas

**Files:**
- Create: `server/src/modules/auth/auth.schemas.ts`, `server/src/modules/auth/auth.service.ts`
- Test: `server/src/modules/auth/auth.service.test.ts`

- [ ] **Step 1: Write failing test `auth.service.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { makeUser } from '../../test/factories';
import { authService } from './auth.service';
import { ApiError } from '../../lib/ApiError';

describe('authService', () => {
  it('login returns tokens + user for valid credentials', async () => {
    await makeUser({ email: 'a@test.dev', password: 'Passw0rd!' });
    const res = await authService.login('a@test.dev', 'Passw0rd!');
    expect(res.accessToken).toBeTruthy();
    expect(res.refreshToken).toBeTruthy();
    expect(res.user.email).toBe('a@test.dev');
    expect((res.user as any).passwordHash).toBeUndefined();
  });
  it('login rejects wrong password', async () => {
    await makeUser({ email: 'b@test.dev', password: 'Passw0rd!' });
    await expect(authService.login('b@test.dev', 'wrong')).rejects.toBeInstanceOf(ApiError);
  });
  it('login rejects inactive user', async () => {
    await makeUser({ email: 'c@test.dev', password: 'Passw0rd!', isActive: false });
    await expect(authService.login('c@test.dev', 'Passw0rd!')).rejects.toBeInstanceOf(ApiError);
  });
  it('register creates a user and hashes password', async () => {
    const user = await authService.register({ email: 'd@test.dev', password: 'Passw0rd!', fullName: 'Dee', role: 'SALES_REP' });
    expect(user.email).toBe('d@test.dev');
    expect((user as any).passwordHash).toBeUndefined();
  });
  it('refresh issues a new access token and rotates refresh', async () => {
    await makeUser({ email: 'e@test.dev', password: 'Passw0rd!' });
    const { refreshToken } = await authService.login('e@test.dev', 'Passw0rd!');
    const rotated = await authService.refresh(refreshToken);
    expect(rotated.accessToken).toBeTruthy();
    expect(rotated.refreshToken).not.toBe(refreshToken);
    // old refresh now revoked
    await expect(authService.refresh(refreshToken)).rejects.toBeInstanceOf(ApiError);
  });
});
```

- [ ] **Step 2: Run — expect FAIL.**

- [ ] **Step 3: Create `server/src/modules/auth/auth.schemas.ts`**

```ts
import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  fullName: z.string().min(1),
  role: z.enum(['ADMIN', 'MANAGER', 'SALES_REP']).default('SALES_REP'),
  managerId: z.string().uuid().optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
```

- [ ] **Step 4: Create `server/src/modules/auth/auth.service.ts`**

```ts
import { prisma } from '../../config/prisma';
import { hashPassword, verifyPassword } from '../../lib/password';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../../lib/tokens';
import { tokenStore } from '../../lib/tokenStore';
import { ApiError } from '../../lib/ApiError';
import type { RegisterInput } from './auth.schemas';
import type { User } from '@prisma/client';

const REFRESH_TTL_SECONDS = 7 * 24 * 60 * 60;

function publicUser(u: User) {
  const { passwordHash, ...rest } = u;
  return rest;
}

async function issueTokens(user: Pick<User, 'id' | 'role'>) {
  const accessToken = signAccessToken({ sub: user.id, role: user.role });
  const { token: refreshToken, jti } = signRefreshToken({ sub: user.id, role: user.role });
  await tokenStore.add(jti, REFRESH_TTL_SECONDS);
  return { accessToken, refreshToken };
}

export const authService = {
  async register(input: RegisterInput) {
    const exists = await prisma.user.findUnique({ where: { email: input.email } });
    if (exists) throw ApiError.conflict('Email already registered');
    const user = await prisma.user.create({
      data: {
        email: input.email,
        fullName: input.fullName,
        role: input.role,
        managerId: input.managerId ?? null,
        passwordHash: await hashPassword(input.password),
      },
    });
    return publicUser(user);
  },

  async login(email: string, password: string) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) throw ApiError.unauthorized('Invalid credentials');
    if (!user.isActive) throw ApiError.forbidden('Account is deactivated');
    if (!(await verifyPassword(password, user.passwordHash))) throw ApiError.unauthorized('Invalid credentials');
    const tokens = await issueTokens(user);
    return { ...tokens, user: publicUser(user) };
  },

  async refresh(refreshToken: string) {
    let claims;
    try { claims = verifyRefreshToken(refreshToken); }
    catch { throw ApiError.unauthorized('Invalid refresh token'); }
    if (await tokenStore.isRevoked(claims.jti)) throw ApiError.unauthorized('Refresh token revoked');
    await tokenStore.revoke(claims.jti); // rotate
    const user = await prisma.user.findUnique({ where: { id: claims.sub } });
    if (!user || !user.isActive) throw ApiError.unauthorized('User unavailable');
    const tokens = await issueTokens(user);
    return { ...tokens, user: publicUser(user) };
  },

  async logout(refreshToken?: string) {
    if (!refreshToken) return;
    try {
      const claims = verifyRefreshToken(refreshToken);
      await tokenStore.revoke(claims.jti);
    } catch { /* already invalid — nothing to do */ }
  },

  async me(userId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw ApiError.notFound('User not found');
    return publicUser(user);
  },
};
```

- [ ] **Step 5: Run — expect PASS.**

Run: `cd server && npx vitest run src/modules/auth/auth.service.test.ts`

- [ ] **Step 6: Commit**

```bash
git add server/src/modules/auth/auth.schemas.ts server/src/modules/auth/auth.service.ts server/src/modules/auth/auth.service.test.ts
git commit -m "feat(server): auth service (register/login/refresh/logout) with token rotation"
```

---

## Task 1.12: Express app + auth controller + routes + cookie helpers

**Files:**
- Create: `server/src/app.ts`, `server/src/routes.ts`, `server/src/modules/auth/auth.controller.ts`, `server/src/modules/auth/auth.routes.ts`, `server/src/lib/cookies.ts`
- Test: `server/src/modules/auth/auth.routes.test.ts`

- [ ] **Step 1: Create `server/src/lib/cookies.ts`**

```ts
import { Response } from 'express';
import { env } from '../config/env';

const base = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
};

export function setAuthCookies(res: Response, accessToken: string, refreshToken: string) {
  res.cookie('accessToken', accessToken, { ...base, maxAge: 15 * 60 * 1000 });
  res.cookie('refreshToken', refreshToken, { ...base, maxAge: 7 * 24 * 60 * 60 * 1000 });
}
export function clearAuthCookies(res: Response) {
  res.clearCookie('accessToken', base);
  res.clearCookie('refreshToken', base);
}
```

- [ ] **Step 2: Create `server/src/modules/auth/auth.controller.ts`**

```ts
import { RequestHandler } from 'express';
import { authService } from './auth.service';
import { setAuthCookies, clearAuthCookies } from '../../lib/cookies';

export const authController = {
  register: (async (req, res) => {
    const user = await authService.register(req.body);
    res.status(201).json(user);
  }) as RequestHandler,

  login: (async (req, res) => {
    const { email, password } = req.body;
    const { accessToken, refreshToken, user } = await authService.login(email, password);
    setAuthCookies(res, accessToken, refreshToken);
    res.json({ accessToken, refreshToken, user });
  }) as RequestHandler,

  refresh: (async (req, res) => {
    const token = req.cookies?.refreshToken ?? req.body?.refreshToken;
    const { accessToken, refreshToken, user } = await authService.refresh(token);
    setAuthCookies(res, accessToken, refreshToken);
    res.json({ accessToken, refreshToken, user });
  }) as RequestHandler,

  logout: (async (req, res) => {
    await authService.logout(req.cookies?.refreshToken ?? req.body?.refreshToken);
    clearAuthCookies(res);
    res.status(204).end();
  }) as RequestHandler,

  me: (async (req, res) => {
    const user = await authService.me(req.user!.id);
    res.json(user);
  }) as RequestHandler,
};
```

> Async controllers throw into Express 4 only if wrapped. We rely on Express catching via a tiny `asyncHandler` — add it next.

- [ ] **Step 3: Create `server/src/lib/asyncHandler.ts`**

```ts
import { RequestHandler } from 'express';
export const ah = (fn: RequestHandler): RequestHandler => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
```

- [ ] **Step 4: Create `server/src/modules/auth/auth.routes.ts`**

```ts
import { Router } from 'express';
import { authController } from './auth.controller';
import { validate } from '../../middleware/validate';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { ah } from '../../lib/asyncHandler';
import { loginSchema, registerSchema } from './auth.schemas';

export const authRoutes = Router();

authRoutes.post('/register', authenticate, authorize('ADMIN'), validate({ body: registerSchema }), ah(authController.register));
authRoutes.post('/login', validate({ body: loginSchema }), ah(authController.login));
authRoutes.post('/refresh', ah(authController.refresh));
authRoutes.post('/logout', ah(authController.logout));
authRoutes.get('/me', authenticate, ah(authController.me));
```

- [ ] **Step 5: Create `server/src/routes.ts` (mount point; more routers added later)**

```ts
import { Router } from 'express';
import { authRoutes } from './modules/auth/auth.routes';

export const apiRouter = Router();
apiRouter.use('/auth', authRoutes);
// Additional module routers are mounted here in later tasks:
// apiRouter.use('/contacts', contactRoutes); etc.
```

- [ ] **Step 6: Create `server/src/app.ts`**

```ts
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import path from 'node:path';
import { env } from './config/env';
import { apiRouter } from './routes';
import { errorHandler } from './middleware/errorHandler';

export function createApp() {
  const app = express();
  app.use(cors({ origin: env.CLIENT_ORIGIN, credentials: true }));
  app.use(express.json());
  app.use(cookieParser());
  app.use('/uploads', express.static(path.resolve(process.cwd(), env.UPLOAD_DIR)));
  app.get('/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api/v1', apiRouter);
  app.use(errorHandler);
  return app;
}
```

- [ ] **Step 7: Write failing test `server/src/modules/auth/auth.routes.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../app';
import { makeUser } from '../../test/factories';
import { signAccessToken } from '../../lib/tokens';

const app = createApp();

describe('auth routes', () => {
  it('POST /login returns tokens and sets cookies', async () => {
    await makeUser({ email: 'login@test.dev', password: 'Passw0rd!' });
    const res = await request(app).post('/api/v1/auth/login').send({ email: 'login@test.dev', password: 'Passw0rd!' });
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeTruthy();
    expect(res.headers['set-cookie'].join(';')).toMatch(/refreshToken/);
  });

  it('POST /login rejects bad credentials with 401', async () => {
    await makeUser({ email: 'x@test.dev', password: 'Passw0rd!' });
    const res = await request(app).post('/api/v1/auth/login').send({ email: 'x@test.dev', password: 'nope' });
    expect(res.status).toBe(401);
  });

  it('POST /register requires ADMIN', async () => {
    const rep = await makeUser({ role: 'SALES_REP' });
    const token = signAccessToken({ sub: rep.id, role: 'SALES_REP' });
    const res = await request(app).post('/api/v1/auth/register')
      .set('Authorization', `Bearer ${token}`)
      .send({ email: 'new@test.dev', password: 'Passw0rd!', fullName: 'New', role: 'SALES_REP' });
    expect(res.status).toBe(403);
  });

  it('ADMIN can register a user (201)', async () => {
    const admin = await makeUser({ role: 'ADMIN' });
    const token = signAccessToken({ sub: admin.id, role: 'ADMIN' });
    const res = await request(app).post('/api/v1/auth/register')
      .set('Authorization', `Bearer ${token}`)
      .send({ email: 'new2@test.dev', password: 'Passw0rd!', fullName: 'New2', role: 'SALES_REP' });
    expect(res.status).toBe(201);
    expect(res.body.email).toBe('new2@test.dev');
  });

  it('GET /me requires auth', async () => {
    const res = await request(app).get('/api/v1/auth/me');
    expect(res.status).toBe(401);
  });
});
```

- [ ] **Step 8: Run — expect PASS.**

Run: `cd server && npx vitest run src/modules/auth/auth.routes.test.ts`

- [ ] **Step 9: Commit**

```bash
git add server/src/app.ts server/src/routes.ts server/src/lib/cookies.ts server/src/lib/asyncHandler.ts server/src/modules/auth/auth.controller.ts server/src/modules/auth/auth.routes.ts server/src/modules/auth/auth.routes.test.ts
git commit -m "feat(server): express app + auth routes/controller with cookie auth"
```

---

## Task 1.13: Server entrypoint + seed

**Files:**
- Create: `server/src/index.ts`, `server/prisma/seed.ts`

- [ ] **Step 1: Create `server/src/index.ts`**

```ts
import { createServer } from 'node:http';
import { createApp } from './app';
import { env } from './config/env';

const app = createApp();
const httpServer = createServer(app);
// Socket.IO is attached here in Phase 2 (Plan 02).
httpServer.listen(env.PORT, () => {
  console.log(`NovaCRM API listening on http://localhost:${env.PORT}`);
});
```

- [ ] **Step 2: Create `server/prisma/seed.ts`**

```ts
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const email = 'admin@novacrm.dev';
  const passwordHash = await bcrypt.hash('Admin123!', 10);
  await prisma.user.upsert({
    where: { email },
    update: {},
    create: { email, fullName: 'NovaCRM Admin', role: 'ADMIN', passwordHash },
  });

  const stages = [
    { name: 'Lead', orderIndex: 0, color: '#94a3b8' },
    { name: 'Qualified', orderIndex: 1, color: '#60a5fa' },
    { name: 'Proposal', orderIndex: 2, color: '#818cf8' },
    { name: 'Negotiation', orderIndex: 3, color: '#a78bfa' },
    { name: 'Won', orderIndex: 4, color: '#34d399' },
    { name: 'Lost', orderIndex: 5, color: '#f87171' },
  ];
  for (const s of stages) {
    const existing = await prisma.pipelineStage.findFirst({ where: { name: s.name } });
    if (!existing) await prisma.pipelineStage.create({ data: s });
  }
  console.log('Seed complete: admin@novacrm.dev / Admin123!');
}

main().finally(() => prisma.$disconnect());
```

- [ ] **Step 3: Run the seed against the dev DB**

Run: `cd server && npm run seed`
Expected: "Seed complete: admin@novacrm.dev / Admin123!"

- [ ] **Step 4: Smoke-test the live server**

Run (two commands):
```bash
cd server && (npm run dev &) && sleep 3 && curl -s localhost:4000/health && \
curl -s -X POST localhost:4000/api/v1/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"admin@novacrm.dev","password":"Admin123!"}'
```
Expected: `{"status":"ok"}` then a JSON body containing `accessToken`. Kill the dev server afterward.

- [ ] **Step 5: Commit**

```bash
git add server/src/index.ts server/prisma/seed.ts
git commit -m "feat(server): http entrypoint and database seed"
```

---

## Task 1.14: Contacts module (canonical CRUD — full TDD)

This is the **exemplar** CRUD module; Companies/Deals/Tasks follow the same shape (later tasks give their complete code more tersely).

**Files:**
- Create: `server/src/modules/contacts/contacts.schemas.ts`, `contacts.service.ts`, `contacts.controller.ts`, `contacts.routes.ts`
- Test: `server/src/modules/contacts/contacts.service.test.ts`, `contacts.routes.test.ts`
- Modify: `server/src/routes.ts`

- [ ] **Step 1: Create `server/src/modules/contacts/contacts.schemas.ts`**

```ts
import { z } from 'zod';

export const contactStatus = z.enum(['LEAD', 'ACTIVE', 'INACTIVE', 'CUSTOMER']);

export const createContactSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  jobTitle: z.string().optional(),
  companyId: z.string().uuid().optional(),
  leadSource: z.string().optional(),
  status: contactStatus.default('LEAD'),
  notes: z.string().optional(),
  customFields: z.record(z.any()).optional(),
  ownerId: z.string().uuid().optional(), // ADMIN/MANAGER may assign; defaults to creator
});

export const updateContactSchema = createContactSchema.partial();

export const listContactsQuery = z.object({
  q: z.string().optional(),
  status: contactStatus.optional(),
  ownerId: z.string().uuid().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const idParam = z.object({ id: z.string().uuid() });

export type CreateContactInput = z.infer<typeof createContactSchema>;
export type UpdateContactInput = z.infer<typeof updateContactSchema>;
export type ListContactsQuery = z.infer<typeof listContactsQuery>;
```

- [ ] **Step 2: Write failing test `contacts.service.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { makeUser } from '../../test/factories';
import { contactService } from './contacts.service';
import { ApiError } from '../../lib/ApiError';

describe('contactService', () => {
  it('creates a contact owned by the creator by default', async () => {
    const rep = await makeUser({ role: 'SALES_REP' });
    const c = await contactService.create({ id: rep.id, role: 'SALES_REP' }, { firstName: 'Ada', lastName: 'Lovelace', status: 'LEAD' });
    expect(c.ownerId).toBe(rep.id);
    expect(c.firstName).toBe('Ada');
  });

  it('lists only own contacts for SALES_REP', async () => {
    const rep = await makeUser({ role: 'SALES_REP' });
    const other = await makeUser({ role: 'SALES_REP' });
    await contactService.create({ id: rep.id, role: 'SALES_REP' }, { firstName: 'Mine', lastName: 'X', status: 'LEAD' });
    await contactService.create({ id: other.id, role: 'SALES_REP' }, { firstName: 'Theirs', lastName: 'Y', status: 'LEAD' });
    const res = await contactService.list({ id: rep.id, role: 'SALES_REP' }, { page: 1, pageSize: 20 });
    expect(res.data).toHaveLength(1);
    expect(res.data[0].firstName).toBe('Mine');
    expect(res.meta.total).toBe(1);
  });

  it('ADMIN sees all contacts', async () => {
    const rep = await makeUser({ role: 'SALES_REP' });
    const admin = await makeUser({ role: 'ADMIN' });
    await contactService.create({ id: rep.id, role: 'SALES_REP' }, { firstName: 'A', lastName: 'B', status: 'LEAD' });
    const res = await contactService.list({ id: admin.id, role: 'ADMIN' }, { page: 1, pageSize: 20 });
    expect(res.meta.total).toBe(1);
  });

  it('full-text search matches by name', async () => {
    const rep = await makeUser({ role: 'ADMIN' });
    await contactService.create({ id: rep.id, role: 'ADMIN' }, { firstName: 'Grace', lastName: 'Hopper', status: 'LEAD' });
    await contactService.create({ id: rep.id, role: 'ADMIN' }, { firstName: 'Alan', lastName: 'Turing', status: 'LEAD' });
    const res = await contactService.list({ id: rep.id, role: 'ADMIN' }, { q: 'Hopper', page: 1, pageSize: 20 });
    expect(res.data).toHaveLength(1);
    expect(res.data[0].lastName).toBe('Hopper');
  });

  it('soft-deletes and hides the contact afterward', async () => {
    const admin = await makeUser({ role: 'ADMIN' });
    const c = await contactService.create({ id: admin.id, role: 'ADMIN' }, { firstName: 'Z', lastName: 'Q', status: 'LEAD' });
    await contactService.remove({ id: admin.id, role: 'ADMIN' }, c.id);
    await expect(contactService.getById({ id: admin.id, role: 'ADMIN' }, c.id)).rejects.toBeInstanceOf(ApiError);
  });

  it('SALES_REP cannot update another rep\'s contact', async () => {
    const owner = await makeUser({ role: 'SALES_REP' });
    const intruder = await makeUser({ role: 'SALES_REP' });
    const c = await contactService.create({ id: owner.id, role: 'SALES_REP' }, { firstName: 'P', lastName: 'R', status: 'LEAD' });
    await expect(
      contactService.update({ id: intruder.id, role: 'SALES_REP' }, c.id, { notes: 'hacked' }),
    ).rejects.toBeInstanceOf(ApiError);
  });
});
```

- [ ] **Step 3: Run — expect FAIL.**

- [ ] **Step 4: Create `server/src/modules/contacts/contacts.service.ts`**

```ts
import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { ApiError } from '../../lib/ApiError';
import { ownerScopeWhere, assertCanAccessOwned, AuthUser } from '../../lib/scope';
import { activityService } from '../activity/activity.service';
import type { CreateContactInput, UpdateContactInput, ListContactsQuery } from './contacts.schemas';

const NOT_DELETED = { deletedAt: null };

export const contactService = {
  async create(user: AuthUser, input: CreateContactInput) {
    const ownerId = input.ownerId && user.role !== 'SALES_REP' ? input.ownerId : user.id;
    const contact = await prisma.contact.create({
      data: {
        firstName: input.firstName,
        lastName: input.lastName,
        email: input.email,
        phone: input.phone,
        jobTitle: input.jobTitle,
        companyId: input.companyId,
        leadSource: input.leadSource,
        status: input.status,
        notes: input.notes,
        customFields: (input.customFields ?? {}) as Prisma.InputJsonValue,
        ownerId,
      },
    });
    await activityService.log({ userId: user.id, entityType: 'contact', entityId: contact.id, action: 'created', changes: { firstName: contact.firstName, lastName: contact.lastName } });
    return contact;
  },

  async list(user: AuthUser, query: ListContactsQuery) {
    const scope = await ownerScopeWhere(user);
    const where: Prisma.ContactWhereInput = { ...NOT_DELETED, ...scope };
    if (query.status) where.status = query.status;
    if (query.ownerId) where.ownerId = query.ownerId; // intersect-friendly: explicit filter

    // Full-text search via raw query returning ids, then hydrate (keeps ordering by rank).
    let idFilter: string[] | undefined;
    if (query.q && query.q.trim()) {
      const rows = await prisma.$queryRaw<{ id: string }[]>`
        SELECT id FROM "Contact"
        WHERE "deletedAt" IS NULL
          AND "searchVector" @@ plainto_tsquery('simple', ${query.q})
        ORDER BY ts_rank("searchVector", plainto_tsquery('simple', ${query.q})) DESC
        LIMIT 500;`;
      idFilter = rows.map((r) => r.id);
      if (idFilter.length === 0) return { data: [], meta: { page: query.page, pageSize: query.pageSize, total: 0 } };
      where.id = { in: idFilter };
    }

    const [total, data] = await Promise.all([
      prisma.contact.count({ where }),
      prisma.contact.findMany({
        where,
        include: { company: { select: { id: true, name: true } }, owner: { select: { id: true, fullName: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
    ]);
    return { data, meta: { page: query.page, pageSize: query.pageSize, total } };
  },

  async getById(user: AuthUser, id: string) {
    const contact = await prisma.contact.findFirst({
      where: { id, ...NOT_DELETED },
      include: {
        company: true,
        owner: { select: { id: true, fullName: true, avatarUrl: true } },
        deals: { where: { deletedAt: null }, take: 5, orderBy: { createdAt: 'desc' }, include: { pipelineStage: true } },
        tasks: { where: { deletedAt: null }, take: 5, orderBy: { createdAt: 'desc' } },
      },
    });
    if (!contact) throw ApiError.notFound('Contact not found');
    await assertCanAccessOwned(user, contact.ownerId);
    const activities = await activityService.listByEntity('contact', id);
    return { ...contact, activities };
  },

  async update(user: AuthUser, id: string, input: UpdateContactInput) {
    const existing = await prisma.contact.findFirst({ where: { id, ...NOT_DELETED } });
    if (!existing) throw ApiError.notFound('Contact not found');
    await assertCanAccessOwned(user, existing.ownerId);
    const data: Prisma.ContactUpdateInput = { ...input } as any;
    if (input.customFields) data.customFields = input.customFields as Prisma.InputJsonValue;
    if (input.ownerId && user.role !== 'SALES_REP') data.owner = { connect: { id: input.ownerId } };
    delete (data as any).ownerId;
    const updated = await prisma.contact.update({ where: { id }, data });
    await activityService.log({ userId: user.id, entityType: 'contact', entityId: id, action: 'updated', changes: input as Prisma.InputJsonValue });
    return updated;
  },

  async remove(user: AuthUser, id: string) {
    const existing = await prisma.contact.findFirst({ where: { id, ...NOT_DELETED } });
    if (!existing) throw ApiError.notFound('Contact not found');
    await assertCanAccessOwned(user, existing.ownerId);
    await prisma.contact.update({ where: { id }, data: { deletedAt: new Date() } });
    await activityService.log({ userId: user.id, entityType: 'contact', entityId: id, action: 'deleted' });
  },
};
```

- [ ] **Step 5: Run service tests — expect PASS.**

Run: `cd server && npx vitest run src/modules/contacts/contacts.service.test.ts`

- [ ] **Step 6: Create `server/src/modules/contacts/contacts.controller.ts`**

```ts
import { RequestHandler } from 'express';
import { contactService } from './contacts.service';

export const contactController = {
  list: (async (req, res) => res.json(await contactService.list(req.user!, req.query as any))) as RequestHandler,
  create: (async (req, res) => res.status(201).json(await contactService.create(req.user!, req.body))) as RequestHandler,
  getById: (async (req, res) => res.json(await contactService.getById(req.user!, req.params.id))) as RequestHandler,
  update: (async (req, res) => res.json(await contactService.update(req.user!, req.params.id, req.body))) as RequestHandler,
  remove: (async (req, res) => { await contactService.remove(req.user!, req.params.id); res.status(204).end(); }) as RequestHandler,
};
```

- [ ] **Step 7: Create `server/src/modules/contacts/contacts.routes.ts`**

```ts
import { Router } from 'express';
import { contactController } from './contacts.controller';
import { authenticate } from '../../middleware/authenticate';
import { validate } from '../../middleware/validate';
import { ah } from '../../lib/asyncHandler';
import { createContactSchema, updateContactSchema, listContactsQuery, idParam } from './contacts.schemas';

export const contactRoutes = Router();
contactRoutes.use(authenticate);
contactRoutes.get('/', validate({ query: listContactsQuery }), ah(contactController.list));
contactRoutes.post('/', validate({ body: createContactSchema }), ah(contactController.create));
contactRoutes.get('/:id', validate({ params: idParam }), ah(contactController.getById));
contactRoutes.patch('/:id', validate({ params: idParam, body: updateContactSchema }), ah(contactController.update));
contactRoutes.delete('/:id', validate({ params: idParam }), ah(contactController.remove));
```

- [ ] **Step 8: Mount in `server/src/routes.ts`**

```ts
import { Router } from 'express';
import { authRoutes } from './modules/auth/auth.routes';
import { contactRoutes } from './modules/contacts/contacts.routes';

export const apiRouter = Router();
apiRouter.use('/auth', authRoutes);
apiRouter.use('/contacts', contactRoutes);
```

- [ ] **Step 9: Write failing test `contacts.routes.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../app';
import { makeUser } from '../../test/factories';
import { signAccessToken } from '../../lib/tokens';

const app = createApp();
const authFor = (u: { id: string; role: any }) => `Bearer ${signAccessToken({ sub: u.id, role: u.role })}`;

describe('contacts routes', () => {
  it('requires authentication', async () => {
    expect((await request(app).get('/api/v1/contacts')).status).toBe(401);
  });
  it('creates and lists a contact', async () => {
    const rep = await makeUser({ role: 'SALES_REP' });
    const create = await request(app).post('/api/v1/contacts').set('Authorization', authFor(rep))
      .send({ firstName: 'Ada', lastName: 'Lovelace' });
    expect(create.status).toBe(201);
    const list = await request(app).get('/api/v1/contacts').set('Authorization', authFor(rep));
    expect(list.status).toBe(200);
    expect(list.body.meta.total).toBe(1);
  });
  it('rejects invalid body with 400', async () => {
    const rep = await makeUser({ role: 'SALES_REP' });
    const res = await request(app).post('/api/v1/contacts').set('Authorization', authFor(rep)).send({ firstName: '' });
    expect(res.status).toBe(400);
  });
});
```

- [ ] **Step 10: Run all contacts tests — expect PASS. Commit.**

```bash
cd server && npx vitest run src/modules/contacts
git add server/src/modules/contacts server/src/routes.ts
git commit -m "feat(server): contacts CRUD with search, RBAC scope, activity logging"
```

---

## Task 1.15: Companies module

**Files:**
- Create: `server/src/modules/companies/companies.schemas.ts`, `companies.service.ts`, `companies.controller.ts`, `companies.routes.ts`
- Test: `server/src/modules/companies/companies.service.test.ts`
- Modify: `server/src/routes.ts`

- [ ] **Step 1: Write failing test `companies.service.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { makeUser } from '../../test/factories';
import { companyService } from './companies.service';

describe('companyService', () => {
  it('creates and gets a company with contacts included', async () => {
    const admin = await makeUser({ role: 'ADMIN' });
    const co = await companyService.create({ id: admin.id, role: 'ADMIN' }, { name: 'Acme', industry: 'Tech' });
    const fetched = await companyService.getById({ id: admin.id, role: 'ADMIN' }, co.id);
    expect(fetched.name).toBe('Acme');
    expect(Array.isArray(fetched.contacts)).toBe(true);
  });
  it('SALES_REP only lists own companies', async () => {
    const rep = await makeUser({ role: 'SALES_REP' });
    const other = await makeUser({ role: 'SALES_REP' });
    await companyService.create({ id: rep.id, role: 'SALES_REP' }, { name: 'Mine' });
    await companyService.create({ id: other.id, role: 'SALES_REP' }, { name: 'Theirs' });
    const res = await companyService.list({ id: rep.id, role: 'SALES_REP' }, { page: 1, pageSize: 20 });
    expect(res.meta.total).toBe(1);
  });
});
```

- [ ] **Step 2: Run — expect FAIL.**

- [ ] **Step 3: Create `server/src/modules/companies/companies.schemas.ts`**

```ts
import { z } from 'zod';

export const createCompanySchema = z.object({
  name: z.string().min(1),
  website: z.string().url().optional().or(z.literal('')).transform((v) => v || undefined),
  industry: z.string().optional(),
  size: z.string().optional(),
  address: z.record(z.any()).optional(),
  customFields: z.record(z.any()).optional(),
  ownerId: z.string().uuid().optional(),
});
export const updateCompanySchema = createCompanySchema.partial();
export const listCompaniesQuery = z.object({
  q: z.string().optional(),
  ownerId: z.string().uuid().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
export const idParam = z.object({ id: z.string().uuid() });
export type CreateCompanyInput = z.infer<typeof createCompanySchema>;
export type UpdateCompanyInput = z.infer<typeof updateCompanySchema>;
export type ListCompaniesQuery = z.infer<typeof listCompaniesQuery>;
```

- [ ] **Step 4: Create `server/src/modules/companies/companies.service.ts`**

```ts
import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { ApiError } from '../../lib/ApiError';
import { ownerScopeWhere, assertCanAccessOwned, AuthUser } from '../../lib/scope';
import type { CreateCompanyInput, UpdateCompanyInput, ListCompaniesQuery } from './companies.schemas';

const NOT_DELETED = { deletedAt: null };

export const companyService = {
  async create(user: AuthUser, input: CreateCompanyInput) {
    const ownerId = input.ownerId && user.role !== 'SALES_REP' ? input.ownerId : user.id;
    return prisma.company.create({
      data: {
        name: input.name,
        website: input.website,
        industry: input.industry,
        size: input.size,
        address: (input.address ?? {}) as Prisma.InputJsonValue,
        customFields: (input.customFields ?? {}) as Prisma.InputJsonValue,
        ownerId,
      },
    });
  },

  async list(user: AuthUser, query: ListCompaniesQuery) {
    const scope = await ownerScopeWhere(user);
    const where: Prisma.CompanyWhereInput = { ...NOT_DELETED, ...scope };
    if (query.q) where.name = { contains: query.q, mode: 'insensitive' };
    if (query.ownerId) where.ownerId = query.ownerId;
    const [total, data] = await Promise.all([
      prisma.company.count({ where }),
      prisma.company.findMany({
        where,
        include: { owner: { select: { id: true, fullName: true } }, _count: { select: { contacts: true, deals: true } } },
        orderBy: { name: 'asc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
    ]);
    return { data, meta: { page: query.page, pageSize: query.pageSize, total } };
  },

  async getById(user: AuthUser, id: string) {
    const company = await prisma.company.findFirst({
      where: { id, ...NOT_DELETED },
      include: {
        owner: { select: { id: true, fullName: true } },
        contacts: { where: { deletedAt: null }, orderBy: { createdAt: 'desc' } },
        deals: { where: { deletedAt: null }, include: { pipelineStage: true } },
      },
    });
    if (!company) throw ApiError.notFound('Company not found');
    await assertCanAccessOwned(user, company.ownerId);
    return company;
  },

  async update(user: AuthUser, id: string, input: UpdateCompanyInput) {
    const existing = await prisma.company.findFirst({ where: { id, ...NOT_DELETED } });
    if (!existing) throw ApiError.notFound('Company not found');
    await assertCanAccessOwned(user, existing.ownerId);
    const data: Prisma.CompanyUpdateInput = { ...input } as any;
    if (input.address) data.address = input.address as Prisma.InputJsonValue;
    if (input.customFields) data.customFields = input.customFields as Prisma.InputJsonValue;
    delete (data as any).ownerId;
    if (input.ownerId && user.role !== 'SALES_REP') data.owner = { connect: { id: input.ownerId } };
    return prisma.company.update({ where: { id }, data });
  },

  async remove(user: AuthUser, id: string) {
    const existing = await prisma.company.findFirst({ where: { id, ...NOT_DELETED } });
    if (!existing) throw ApiError.notFound('Company not found');
    await assertCanAccessOwned(user, existing.ownerId);
    await prisma.company.update({ where: { id }, data: { deletedAt: new Date() } });
  },
};
```

- [ ] **Step 5: Create `companies.controller.ts`** (mirror of contacts controller)

```ts
import { RequestHandler } from 'express';
import { companyService } from './companies.service';

export const companyController = {
  list: (async (req, res) => res.json(await companyService.list(req.user!, req.query as any))) as RequestHandler,
  create: (async (req, res) => res.status(201).json(await companyService.create(req.user!, req.body))) as RequestHandler,
  getById: (async (req, res) => res.json(await companyService.getById(req.user!, req.params.id))) as RequestHandler,
  update: (async (req, res) => res.json(await companyService.update(req.user!, req.params.id, req.body))) as RequestHandler,
  remove: (async (req, res) => { await companyService.remove(req.user!, req.params.id); res.status(204).end(); }) as RequestHandler,
};
```

- [ ] **Step 6: Create `companies.routes.ts`**

```ts
import { Router } from 'express';
import { companyController } from './companies.controller';
import { authenticate } from '../../middleware/authenticate';
import { validate } from '../../middleware/validate';
import { ah } from '../../lib/asyncHandler';
import { createCompanySchema, updateCompanySchema, listCompaniesQuery, idParam } from './companies.schemas';

export const companyRoutes = Router();
companyRoutes.use(authenticate);
companyRoutes.get('/', validate({ query: listCompaniesQuery }), ah(companyController.list));
companyRoutes.post('/', validate({ body: createCompanySchema }), ah(companyController.create));
companyRoutes.get('/:id', validate({ params: idParam }), ah(companyController.getById));
companyRoutes.patch('/:id', validate({ params: idParam, body: updateCompanySchema }), ah(companyController.update));
companyRoutes.delete('/:id', validate({ params: idParam }), ah(companyController.remove));
```

- [ ] **Step 7: Mount in `routes.ts`** — add `import { companyRoutes } from './modules/companies/companies.routes';` and `apiRouter.use('/companies', companyRoutes);`

- [ ] **Step 8: Run — expect PASS. Commit.**

```bash
cd server && npx vitest run src/modules/companies
git add server/src/modules/companies server/src/routes.ts
git commit -m "feat(server): companies CRUD with RBAC scope"
```

---

## Task 1.16: Pipeline stages module

**Files:**
- Create: `server/src/modules/stages/stages.schemas.ts`, `stages.service.ts`, `stages.controller.ts`, `stages.routes.ts`
- Test: `server/src/modules/stages/stages.service.test.ts`
- Modify: `server/src/routes.ts`

- [ ] **Step 1: Write failing test**

```ts
import { describe, it, expect } from 'vitest';
import { stageService } from './stages.service';

describe('stageService', () => {
  it('lists stages ordered by orderIndex', async () => {
    await stageService.create({ name: 'B', orderIndex: 1 });
    await stageService.create({ name: 'A', orderIndex: 0 });
    const stages = await stageService.list();
    expect(stages.map((s) => s.name)).toEqual(['A', 'B']);
  });
  it('reorders stages', async () => {
    const a = await stageService.create({ name: 'A', orderIndex: 0 });
    const b = await stageService.create({ name: 'B', orderIndex: 1 });
    await stageService.reorder([{ id: b.id, orderIndex: 0 }, { id: a.id, orderIndex: 1 }]);
    const stages = await stageService.list();
    expect(stages.map((s) => s.name)).toEqual(['B', 'A']);
  });
});
```

- [ ] **Step 2: Run — expect FAIL.**

- [ ] **Step 3: Create `stages.schemas.ts`**

```ts
import { z } from 'zod';
export const createStageSchema = z.object({
  name: z.string().min(1),
  orderIndex: z.coerce.number().int().min(0),
  color: z.string().optional(),
});
export const reorderSchema = z.object({
  order: z.array(z.object({ id: z.string().uuid(), orderIndex: z.number().int().min(0) })).min(1),
});
export const idParam = z.object({ id: z.string().uuid() });
export type CreateStageInput = z.infer<typeof createStageSchema>;
```

- [ ] **Step 4: Create `stages.service.ts`**

```ts
import { prisma } from '../../config/prisma';
import { ApiError } from '../../lib/ApiError';
import type { CreateStageInput } from './stages.schemas';

export const stageService = {
  list() { return prisma.pipelineStage.findMany({ orderBy: { orderIndex: 'asc' } }); },
  create(input: CreateStageInput) { return prisma.pipelineStage.create({ data: input }); },
  async reorder(order: { id: string; orderIndex: number }[]) {
    await prisma.$transaction(order.map((o) => prisma.pipelineStage.update({ where: { id: o.id }, data: { orderIndex: o.orderIndex } })));
    return this.list();
  },
  async remove(id: string) {
    const deals = await prisma.deal.count({ where: { pipelineStageId: id, deletedAt: null } });
    if (deals > 0) throw ApiError.conflict('Cannot delete a stage that still has deals');
    await prisma.pipelineStage.delete({ where: { id } });
  },
};
```

- [ ] **Step 5: Create `stages.controller.ts`**

```ts
import { RequestHandler } from 'express';
import { stageService } from './stages.service';

export const stageController = {
  list: (async (_req, res) => res.json(await stageService.list())) as RequestHandler,
  create: (async (req, res) => res.status(201).json(await stageService.create(req.body))) as RequestHandler,
  reorder: (async (req, res) => res.json(await stageService.reorder(req.body.order))) as RequestHandler,
  remove: (async (req, res) => { await stageService.remove(req.params.id); res.status(204).end(); }) as RequestHandler,
};
```

- [ ] **Step 6: Create `stages.routes.ts`**

```ts
import { Router } from 'express';
import { stageController } from './stages.controller';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { validate } from '../../middleware/validate';
import { ah } from '../../lib/asyncHandler';
import { createStageSchema, reorderSchema, idParam } from './stages.schemas';

export const stageRoutes = Router();
stageRoutes.use(authenticate);
stageRoutes.get('/', ah(stageController.list));
stageRoutes.post('/', authorize('ADMIN', 'MANAGER'), validate({ body: createStageSchema }), ah(stageController.create));
stageRoutes.put('/reorder', authorize('ADMIN', 'MANAGER'), validate({ body: reorderSchema }), ah(stageController.reorder));
stageRoutes.delete('/:id', authorize('ADMIN'), validate({ params: idParam }), ah(stageController.remove));
```

- [ ] **Step 7: Mount in `routes.ts`** as `apiRouter.use('/pipeline-stages', stageRoutes);`

- [ ] **Step 8: Run — expect PASS. Commit.**

```bash
cd server && npx vitest run src/modules/stages
git add server/src/modules/stages server/src/routes.ts
git commit -m "feat(server): pipeline stages CRUD + reorder"
```

---

## Task 1.17: Deals module (with stage move)

**Files:**
- Create: `server/src/modules/deals/deals.schemas.ts`, `deals.service.ts`, `deals.controller.ts`, `deals.routes.ts`
- Test: `server/src/modules/deals/deals.service.test.ts`
- Modify: `server/src/routes.ts`

- [ ] **Step 1: Write failing test `deals.service.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { makeUser, makeStage } from '../../test/factories';
import { dealService } from './deals.service';
import { prisma } from '../../config/prisma';

describe('dealService', () => {
  it('creates a deal and logs activity', async () => {
    const admin = await makeUser({ role: 'ADMIN' });
    const stage = await makeStage('Lead', 0);
    const deal = await dealService.create({ id: admin.id, role: 'ADMIN' }, { title: 'Big Deal', value: 1000, pipelineStageId: stage.id, probability: 20 });
    expect(deal.title).toBe('Big Deal');
    const logs = await prisma.activityLog.findMany({ where: { entityType: 'deal', entityId: deal.id } });
    expect(logs.some((l) => l.action === 'created')).toBe(true);
  });

  it('moveStage updates stage and logs a stage change', async () => {
    const admin = await makeUser({ role: 'ADMIN' });
    const lead = await makeStage('Lead', 0);
    const won = await makeStage('Won', 1);
    const deal = await dealService.create({ id: admin.id, role: 'ADMIN' }, { title: 'X', value: 1, pipelineStageId: lead.id });
    const moved = await dealService.moveStage({ id: admin.id, role: 'ADMIN' }, deal.id, won.id);
    expect(moved.pipelineStageId).toBe(won.id);
    const logs = await prisma.activityLog.findMany({ where: { entityType: 'deal', entityId: deal.id, action: 'stage_changed' } });
    expect(logs).toHaveLength(1);
  });

  it('filters deals by stage', async () => {
    const admin = await makeUser({ role: 'ADMIN' });
    const s1 = await makeStage('A', 0);
    const s2 = await makeStage('B', 1);
    await dealService.create({ id: admin.id, role: 'ADMIN' }, { title: 'd1', value: 1, pipelineStageId: s1.id });
    await dealService.create({ id: admin.id, role: 'ADMIN' }, { title: 'd2', value: 1, pipelineStageId: s2.id });
    const res = await dealService.list({ id: admin.id, role: 'ADMIN' }, { pipelineStageId: s1.id, page: 1, pageSize: 20 });
    expect(res.meta.total).toBe(1);
  });
});
```

- [ ] **Step 2: Run — expect FAIL.**

- [ ] **Step 3: Create `deals.schemas.ts`**

```ts
import { z } from 'zod';

export const createDealSchema = z.object({
  title: z.string().min(1),
  value: z.coerce.number().min(0).default(0),
  currency: z.string().length(3).default('USD'),
  pipelineStageId: z.string().uuid(),
  contactId: z.string().uuid().optional(),
  companyId: z.string().uuid().optional(),
  expectedCloseDate: z.coerce.date().optional(),
  probability: z.coerce.number().int().min(0).max(100).default(0),
  customFields: z.record(z.any()).optional(),
  ownerId: z.string().uuid().optional(),
});
export const updateDealSchema = createDealSchema.partial();
export const moveStageSchema = z.object({ pipelineStageId: z.string().uuid() });
export const listDealsQuery = z.object({
  pipelineStageId: z.string().uuid().optional(),
  ownerId: z.string().uuid().optional(),
  companyId: z.string().uuid().optional(),
  contactId: z.string().uuid().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(50),
});
export const idParam = z.object({ id: z.string().uuid() });
export type CreateDealInput = z.infer<typeof createDealSchema>;
export type UpdateDealInput = z.infer<typeof updateDealSchema>;
export type ListDealsQuery = z.infer<typeof listDealsQuery>;
```

- [ ] **Step 4: Create `deals.service.ts`**

```ts
import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { ApiError } from '../../lib/ApiError';
import { ownerScopeWhere, assertCanAccessOwned, AuthUser } from '../../lib/scope';
import { activityService } from '../activity/activity.service';
import type { CreateDealInput, UpdateDealInput, ListDealsQuery } from './deals.schemas';

const NOT_DELETED = { deletedAt: null };
const dealInclude = {
  pipelineStage: true,
  owner: { select: { id: true, fullName: true } },
  contact: { select: { id: true, firstName: true, lastName: true } },
  company: { select: { id: true, name: true } },
} satisfies Prisma.DealInclude;

export const dealService = {
  async create(user: AuthUser, input: CreateDealInput) {
    const ownerId = input.ownerId && user.role !== 'SALES_REP' ? input.ownerId : user.id;
    const deal = await prisma.deal.create({
      data: {
        title: input.title,
        value: new Prisma.Decimal(input.value),
        currency: input.currency,
        pipelineStageId: input.pipelineStageId,
        contactId: input.contactId,
        companyId: input.companyId,
        expectedCloseDate: input.expectedCloseDate,
        probability: input.probability,
        customFields: (input.customFields ?? {}) as Prisma.InputJsonValue,
        ownerId,
      },
      include: dealInclude,
    });
    await activityService.log({ userId: user.id, entityType: 'deal', entityId: deal.id, action: 'created', changes: { title: deal.title } });
    return deal;
  },

  async list(user: AuthUser, query: ListDealsQuery) {
    const scope = await ownerScopeWhere(user);
    const where: Prisma.DealWhereInput = { ...NOT_DELETED, ...scope };
    if (query.pipelineStageId) where.pipelineStageId = query.pipelineStageId;
    if (query.ownerId) where.ownerId = query.ownerId;
    if (query.companyId) where.companyId = query.companyId;
    if (query.contactId) where.contactId = query.contactId;
    const [total, data] = await Promise.all([
      prisma.deal.count({ where }),
      prisma.deal.findMany({ where, include: dealInclude, orderBy: { createdAt: 'desc' }, skip: (query.page - 1) * query.pageSize, take: query.pageSize }),
    ]);
    return { data, meta: { page: query.page, pageSize: query.pageSize, total } };
  },

  async getById(user: AuthUser, id: string) {
    const deal = await prisma.deal.findFirst({
      where: { id, ...NOT_DELETED },
      include: { ...dealInclude, tasks: { where: { deletedAt: null }, orderBy: { createdAt: 'desc' } } },
    });
    if (!deal) throw ApiError.notFound('Deal not found');
    await assertCanAccessOwned(user, deal.ownerId);
    const activities = await activityService.listByEntity('deal', id);
    return { ...deal, activities };
  },

  async update(user: AuthUser, id: string, input: UpdateDealInput) {
    const existing = await prisma.deal.findFirst({ where: { id, ...NOT_DELETED } });
    if (!existing) throw ApiError.notFound('Deal not found');
    await assertCanAccessOwned(user, existing.ownerId);
    const data: Prisma.DealUpdateInput = { ...input } as any;
    if (input.value !== undefined) data.value = new Prisma.Decimal(input.value);
    if (input.customFields) data.customFields = input.customFields as Prisma.InputJsonValue;
    delete (data as any).ownerId;
    delete (data as any).pipelineStageId; // stage moves go through moveStage
    if (input.ownerId && user.role !== 'SALES_REP') data.owner = { connect: { id: input.ownerId } };
    const updated = await prisma.deal.update({ where: { id }, data, include: dealInclude });
    await activityService.log({ userId: user.id, entityType: 'deal', entityId: id, action: 'updated', changes: input as Prisma.InputJsonValue });
    return updated;
  },

  async moveStage(user: AuthUser, id: string, pipelineStageId: string) {
    const existing = await prisma.deal.findFirst({ where: { id, ...NOT_DELETED } });
    if (!existing) throw ApiError.notFound('Deal not found');
    await assertCanAccessOwned(user, existing.ownerId);
    const updated = await prisma.deal.update({ where: { id }, data: { pipelineStageId }, include: dealInclude });
    await activityService.log({ userId: user.id, entityType: 'deal', entityId: id, action: 'stage_changed', changes: { from: existing.pipelineStageId, to: pipelineStageId } });
    return updated;
  },

  async remove(user: AuthUser, id: string) {
    const existing = await prisma.deal.findFirst({ where: { id, ...NOT_DELETED } });
    if (!existing) throw ApiError.notFound('Deal not found');
    await assertCanAccessOwned(user, existing.ownerId);
    await prisma.deal.update({ where: { id }, data: { deletedAt: new Date() } });
    await activityService.log({ userId: user.id, entityType: 'deal', entityId: id, action: 'deleted' });
  },
};
```

- [ ] **Step 5: Create `deals.controller.ts`**

```ts
import { RequestHandler } from 'express';
import { dealService } from './deals.service';

export const dealController = {
  list: (async (req, res) => res.json(await dealService.list(req.user!, req.query as any))) as RequestHandler,
  create: (async (req, res) => res.status(201).json(await dealService.create(req.user!, req.body))) as RequestHandler,
  getById: (async (req, res) => res.json(await dealService.getById(req.user!, req.params.id))) as RequestHandler,
  update: (async (req, res) => res.json(await dealService.update(req.user!, req.params.id, req.body))) as RequestHandler,
  moveStage: (async (req, res) => res.json(await dealService.moveStage(req.user!, req.params.id, req.body.pipelineStageId))) as RequestHandler,
  remove: (async (req, res) => { await dealService.remove(req.user!, req.params.id); res.status(204).end(); }) as RequestHandler,
};
```

- [ ] **Step 6: Create `deals.routes.ts`**

```ts
import { Router } from 'express';
import { dealController } from './deals.controller';
import { authenticate } from '../../middleware/authenticate';
import { validate } from '../../middleware/validate';
import { ah } from '../../lib/asyncHandler';
import { createDealSchema, updateDealSchema, moveStageSchema, listDealsQuery, idParam } from './deals.schemas';

export const dealRoutes = Router();
dealRoutes.use(authenticate);
dealRoutes.get('/', validate({ query: listDealsQuery }), ah(dealController.list));
dealRoutes.post('/', validate({ body: createDealSchema }), ah(dealController.create));
dealRoutes.get('/:id', validate({ params: idParam }), ah(dealController.getById));
dealRoutes.patch('/:id/stage', validate({ params: idParam, body: moveStageSchema }), ah(dealController.moveStage));
dealRoutes.patch('/:id', validate({ params: idParam, body: updateDealSchema }), ah(dealController.update));
dealRoutes.delete('/:id', validate({ params: idParam }), ah(dealController.remove));
```

> Order matters: `/:id/stage` is declared before `/:id` so the more specific route matches first.

- [ ] **Step 7: Mount in `routes.ts`** as `apiRouter.use('/deals', dealRoutes);`

- [ ] **Step 8: Run — expect PASS. Commit.**

```bash
cd server && npx vitest run src/modules/deals
git add server/src/modules/deals server/src/routes.ts
git commit -m "feat(server): deals CRUD + stage move with activity logging"
```

---

## Task 1.18: Tasks module

**Files:**
- Create: `server/src/modules/tasks/tasks.schemas.ts`, `tasks.service.ts`, `tasks.controller.ts`, `tasks.routes.ts`
- Test: `server/src/modules/tasks/tasks.service.test.ts`
- Modify: `server/src/routes.ts`

- [ ] **Step 1: Write failing test `tasks.service.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { makeUser } from '../../test/factories';
import { taskService } from './tasks.service';

describe('taskService', () => {
  it('creates a task assigned to a user, logs activity', async () => {
    const creator = await makeUser({ role: 'MANAGER' });
    const assignee = await makeUser({ role: 'SALES_REP' });
    const t = await taskService.create({ id: creator.id, role: 'MANAGER' }, { title: 'Call lead', assignedToId: assignee.id, priority: 'HIGH' });
    expect(t.assignedToId).toBe(assignee.id);
    expect(t.createdById).toBe(creator.id);
  });

  it('lists "my" tasks (assigned to me) by default', async () => {
    const me = await makeUser({ role: 'SALES_REP' });
    const other = await makeUser({ role: 'SALES_REP' });
    await taskService.create({ id: me.id, role: 'SALES_REP' }, { title: 'mine', assignedToId: me.id });
    await taskService.create({ id: other.id, role: 'SALES_REP' }, { title: 'theirs', assignedToId: other.id });
    const res = await taskService.list({ id: me.id, role: 'SALES_REP' }, { mine: true, page: 1, pageSize: 20 });
    expect(res.meta.total).toBe(1);
  });

  it('sets completedAt when status becomes COMPLETED', async () => {
    const me = await makeUser({ role: 'SALES_REP' });
    const t = await taskService.create({ id: me.id, role: 'SALES_REP' }, { title: 'x', assignedToId: me.id });
    const updated = await taskService.update({ id: me.id, role: 'SALES_REP' }, t.id, { status: 'COMPLETED' });
    expect(updated.completedAt).not.toBeNull();
  });
});
```

- [ ] **Step 2: Run — expect FAIL.**

- [ ] **Step 3: Create `tasks.schemas.ts`**

```ts
import { z } from 'zod';
export const taskPriority = z.enum(['LOW', 'MEDIUM', 'HIGH']);
export const taskStatus = z.enum(['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']);

export const createTaskSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  dueDate: z.coerce.date().optional(),
  priority: taskPriority.default('MEDIUM'),
  status: taskStatus.default('PENDING'),
  assignedToId: z.string().uuid(),
  relatedContactId: z.string().uuid().optional(),
  relatedDealId: z.string().uuid().optional(),
});
export const updateTaskSchema = createTaskSchema.partial();
export const listTasksQuery = z.object({
  mine: z.coerce.boolean().optional(),
  status: taskStatus.optional(),
  priority: taskPriority.optional(),
  assignedToId: z.string().uuid().optional(),
  relatedDealId: z.string().uuid().optional(),
  relatedContactId: z.string().uuid().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
export const idParam = z.object({ id: z.string().uuid() });
export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type ListTasksQuery = z.infer<typeof listTasksQuery>;
```

- [ ] **Step 4: Create `tasks.service.ts`**

```ts
import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { ApiError } from '../../lib/ApiError';
import { ownerScopeWhere, AuthUser } from '../../lib/scope';
import { activityService } from '../activity/activity.service';
import type { CreateTaskInput, UpdateTaskInput, ListTasksQuery } from './tasks.schemas';

const NOT_DELETED = { deletedAt: null };
const taskInclude = {
  assignedTo: { select: { id: true, fullName: true, avatarUrl: true } },
  createdBy: { select: { id: true, fullName: true } },
  relatedContact: { select: { id: true, firstName: true, lastName: true } },
  relatedDeal: { select: { id: true, title: true } },
} satisfies Prisma.TaskInclude;

export const taskService = {
  async create(user: AuthUser, input: CreateTaskInput) {
    const task = await prisma.task.create({
      data: { ...input, createdById: user.id },
      include: taskInclude,
    });
    await activityService.log({ userId: user.id, entityType: 'task', entityId: task.id, action: 'created', changes: { title: task.title, assignedToId: task.assignedToId } });
    return task;
  },

  async list(user: AuthUser, query: ListTasksQuery) {
    const where: Prisma.TaskWhereInput = { ...NOT_DELETED };
    if (query.mine) where.assignedToId = user.id;
    else {
      // non-mine listing respects RBAC: reps see tasks they created or are assigned;
      // managers/admins see within their owner scope (by assignee ownership proxy).
      if (user.role === 'SALES_REP') where.OR = [{ assignedToId: user.id }, { createdById: user.id }];
      else {
        const scope = await ownerScopeWhere(user);
        if (scope.ownerId) where.assignedToId = { in: scope.ownerId.in };
      }
    }
    if (query.status) where.status = query.status;
    if (query.priority) where.priority = query.priority;
    if (query.assignedToId) where.assignedToId = query.assignedToId;
    if (query.relatedDealId) where.relatedDealId = query.relatedDealId;
    if (query.relatedContactId) where.relatedContactId = query.relatedContactId;

    const [total, data] = await Promise.all([
      prisma.task.count({ where }),
      prisma.task.findMany({ where, include: taskInclude, orderBy: [{ dueDate: 'asc' }, { createdAt: 'desc' }], skip: (query.page - 1) * query.pageSize, take: query.pageSize }),
    ]);
    return { data, meta: { page: query.page, pageSize: query.pageSize, total } };
  },

  async update(user: AuthUser, id: string, input: UpdateTaskInput) {
    const existing = await prisma.task.findFirst({ where: { id, ...NOT_DELETED } });
    if (!existing) throw ApiError.notFound('Task not found');
    if (user.role === 'SALES_REP' && existing.assignedToId !== user.id && existing.createdById !== user.id) {
      throw ApiError.forbidden('You cannot modify this task');
    }
    const data: Prisma.TaskUpdateInput = { ...input } as any;
    if (input.status === 'COMPLETED' && !existing.completedAt) data.completedAt = new Date();
    if (input.status && input.status !== 'COMPLETED') data.completedAt = null;
    const updated = await prisma.task.update({ where: { id }, data, include: taskInclude });
    const action = input.assignedToId && input.assignedToId !== existing.assignedToId ? 'assigned' : 'updated';
    await activityService.log({ userId: user.id, entityType: 'task', entityId: id, action, changes: input as Prisma.InputJsonValue });
    return updated;
  },

  async remove(user: AuthUser, id: string) {
    const existing = await prisma.task.findFirst({ where: { id, ...NOT_DELETED } });
    if (!existing) throw ApiError.notFound('Task not found');
    if (user.role === 'SALES_REP' && existing.createdById !== user.id && existing.assignedToId !== user.id) {
      throw ApiError.forbidden('You cannot delete this task');
    }
    await prisma.task.update({ where: { id }, data: { deletedAt: new Date() } });
    await activityService.log({ userId: user.id, entityType: 'task', entityId: id, action: 'deleted' });
  },
};
```

- [ ] **Step 5: Create `tasks.controller.ts`**

```ts
import { RequestHandler } from 'express';
import { taskService } from './tasks.service';

export const taskController = {
  list: (async (req, res) => res.json(await taskService.list(req.user!, req.query as any))) as RequestHandler,
  create: (async (req, res) => res.status(201).json(await taskService.create(req.user!, req.body))) as RequestHandler,
  update: (async (req, res) => res.json(await taskService.update(req.user!, req.params.id, req.body))) as RequestHandler,
  remove: (async (req, res) => { await taskService.remove(req.user!, req.params.id); res.status(204).end(); }) as RequestHandler,
};
```

- [ ] **Step 6: Create `tasks.routes.ts`**

```ts
import { Router } from 'express';
import { taskController } from './tasks.controller';
import { authenticate } from '../../middleware/authenticate';
import { validate } from '../../middleware/validate';
import { ah } from '../../lib/asyncHandler';
import { createTaskSchema, updateTaskSchema, listTasksQuery, idParam } from './tasks.schemas';

export const taskRoutes = Router();
taskRoutes.use(authenticate);
taskRoutes.get('/', validate({ query: listTasksQuery }), ah(taskController.list));
taskRoutes.post('/', validate({ body: createTaskSchema }), ah(taskController.create));
taskRoutes.patch('/:id', validate({ params: idParam, body: updateTaskSchema }), ah(taskController.update));
taskRoutes.delete('/:id', validate({ params: idParam }), ah(taskController.remove));
```

- [ ] **Step 7: Mount in `routes.ts`** as `apiRouter.use('/tasks', taskRoutes);`

- [ ] **Step 8: Run — expect PASS. Commit.**

```bash
cd server && npx vitest run src/modules/tasks
git add server/src/modules/tasks server/src/routes.ts
git commit -m "feat(server): tasks CRUD with assignment + completion tracking"
```

---

## Task 1.19: Comments module

**Files:**
- Create: `server/src/modules/comments/comments.schemas.ts`, `comments.service.ts`, `comments.controller.ts`, `comments.routes.ts`
- Test: `server/src/modules/comments/comments.service.test.ts`
- Modify: `server/src/routes.ts`

- [ ] **Step 1: Write failing test**

```ts
import { describe, it, expect } from 'vitest';
import { makeUser } from '../../test/factories';
import { commentService } from './comments.service';
import { ApiError } from '../../lib/ApiError';

describe('commentService', () => {
  it('creates and lists comments for an entity', async () => {
    const u = await makeUser();
    const entityId = (await makeUser()).id;
    await commentService.create(u.id, { entityType: 'contact', entityId, body: 'Hello' });
    const list = await commentService.listByEntity('contact', entityId);
    expect(list).toHaveLength(1);
    expect(list[0].body).toBe('Hello');
  });
  it('only owner or admin can delete', async () => {
    const author = await makeUser({ role: 'SALES_REP' });
    const intruder = await makeUser({ role: 'SALES_REP' });
    const entityId = (await makeUser()).id;
    const c = await commentService.create(author.id, { entityType: 'deal', entityId, body: 'mine' });
    await expect(commentService.remove({ id: intruder.id, role: 'SALES_REP' }, c.id)).rejects.toBeInstanceOf(ApiError);
    await commentService.remove({ id: author.id, role: 'SALES_REP' }, c.id); // ok
  });
});
```

- [ ] **Step 2: Run — expect FAIL.**

- [ ] **Step 3: Create `comments.schemas.ts`**

```ts
import { z } from 'zod';
export const createCommentSchema = z.object({
  entityType: z.enum(['contact', 'company', 'deal', 'task']),
  entityId: z.string().uuid(),
  body: z.string().min(1).max(5000),
});
export const listCommentsQuery = z.object({
  entityType: z.enum(['contact', 'company', 'deal', 'task']),
  entityId: z.string().uuid(),
});
export const idParam = z.object({ id: z.string().uuid() });
export type CreateCommentInput = z.infer<typeof createCommentSchema>;
```

- [ ] **Step 4: Create `comments.service.ts`**

```ts
import { prisma } from '../../config/prisma';
import { ApiError } from '../../lib/ApiError';
import { AuthUser } from '../../lib/scope';
import type { CreateCommentInput } from './comments.schemas';

export const commentService = {
  create(userId: string, input: CreateCommentInput) {
    return prisma.comment.create({
      data: { userId, entityType: input.entityType, entityId: input.entityId, body: input.body },
      include: { user: { select: { id: true, fullName: true, avatarUrl: true } } },
    });
  },
  listByEntity(entityType: string, entityId: string) {
    return prisma.comment.findMany({
      where: { entityType, entityId },
      orderBy: { createdAt: 'asc' },
      include: { user: { select: { id: true, fullName: true, avatarUrl: true } } },
    });
  },
  async remove(user: AuthUser, id: string) {
    const comment = await prisma.comment.findUnique({ where: { id } });
    if (!comment) throw ApiError.notFound('Comment not found');
    if (user.role !== 'ADMIN' && comment.userId !== user.id) throw ApiError.forbidden('Cannot delete this comment');
    await prisma.comment.delete({ where: { id } });
  },
};
```

- [ ] **Step 5: Create `comments.controller.ts`**

```ts
import { RequestHandler } from 'express';
import { commentService } from './comments.service';

export const commentController = {
  list: (async (req, res) => res.json(await commentService.listByEntity(req.query.entityType as string, req.query.entityId as string))) as RequestHandler,
  create: (async (req, res) => res.status(201).json(await commentService.create(req.user!.id, req.body))) as RequestHandler,
  remove: (async (req, res) => { await commentService.remove(req.user!, req.params.id); res.status(204).end(); }) as RequestHandler,
};
```

- [ ] **Step 6: Create `comments.routes.ts`**

```ts
import { Router } from 'express';
import { commentController } from './comments.controller';
import { authenticate } from '../../middleware/authenticate';
import { validate } from '../../middleware/validate';
import { ah } from '../../lib/asyncHandler';
import { createCommentSchema, listCommentsQuery, idParam } from './comments.schemas';

export const commentRoutes = Router();
commentRoutes.use(authenticate);
commentRoutes.get('/', validate({ query: listCommentsQuery }), ah(commentController.list));
commentRoutes.post('/', validate({ body: createCommentSchema }), ah(commentController.create));
commentRoutes.delete('/:id', validate({ params: idParam }), ah(commentController.remove));
```

- [ ] **Step 7: Mount in `routes.ts`** as `apiRouter.use('/comments', commentRoutes);`

- [ ] **Step 8: Run — expect PASS. Commit.**

```bash
cd server && npx vitest run src/modules/comments
git add server/src/modules/comments server/src/routes.ts
git commit -m "feat(server): comments by entity with owner/admin delete"
```

---

## Task 1.20: Activity routes (timeline endpoint)

**Files:**
- Create: `server/src/modules/activity/activity.controller.ts`, `activity.routes.ts`
- Modify: `server/src/routes.ts`

- [ ] **Step 1: Create `activity.controller.ts`**

```ts
import { RequestHandler } from 'express';
import { activityService } from './activity.service';

export const activityController = {
  listByEntity: (async (req, res) =>
    res.json(await activityService.listByEntity(req.query.entityType as string, req.query.entityId as string))) as RequestHandler,
};
```

- [ ] **Step 2: Create `activity.routes.ts`**

```ts
import { Router } from 'express';
import { z } from 'zod';
import { activityController } from './activity.controller';
import { authenticate } from '../../middleware/authenticate';
import { validate } from '../../middleware/validate';
import { ah } from '../../lib/asyncHandler';

const listQuery = z.object({ entityType: z.string().min(1), entityId: z.string().uuid() });

export const activityRoutes = Router();
activityRoutes.use(authenticate);
activityRoutes.get('/', validate({ query: listQuery }), ah(activityController.listByEntity));
```

- [ ] **Step 3: Mount in `routes.ts`** as `apiRouter.use('/activity', activityRoutes);`

- [ ] **Step 4: Smoke test via supertest-free curl** (server running):

Run: `curl -s "localhost:4000/api/v1/activity?entityType=contact&entityId=<uuid>" -H "Authorization: Bearer <token>"`
Expected: `[]` or array of activity rows. Commit.

```bash
git add server/src/modules/activity/activity.controller.ts server/src/modules/activity/activity.routes.ts server/src/routes.ts
git commit -m "feat(server): activity timeline endpoint"
```

---

## Task 1.21: Reports module

**Files:**
- Create: `server/src/modules/reports/reports.service.ts`, `reports.controller.ts`, `reports.routes.ts`
- Test: `server/src/modules/reports/reports.service.test.ts`
- Modify: `server/src/routes.ts`

- [ ] **Step 1: Write failing test `reports.service.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { makeUser, makeStage } from '../../test/factories';
import { dealService } from '../deals/deals.service';
import { reportService } from './reports.service';

describe('reportService.salesSummary', () => {
  it('aggregates pipeline value by stage and avg deal size', async () => {
    const admin = await makeUser({ role: 'ADMIN' });
    const lead = await makeStage('Lead', 0);
    const won = await makeStage('Won', 1);
    await dealService.create({ id: admin.id, role: 'ADMIN' }, { title: 'a', value: 100, pipelineStageId: lead.id });
    await dealService.create({ id: admin.id, role: 'ADMIN' }, { title: 'b', value: 300, pipelineStageId: won.id });
    const summary = await reportService.salesSummary({ id: admin.id, role: 'ADMIN' });
    expect(summary.totalPipelineValue).toBe(400);
    expect(summary.avgDealSize).toBe(200);
    const leadBucket = summary.byStage.find((s) => s.stageName === 'Lead');
    expect(leadBucket?.value).toBe(100);
  });
});
```

- [ ] **Step 2: Run — expect FAIL.**

- [ ] **Step 3: Create `reports.service.ts`**

```ts
import { prisma } from '../../config/prisma';
import { ownerScopeWhere, AuthUser } from '../../lib/scope';

export const reportService = {
  async salesSummary(user: AuthUser) {
    const scope = await ownerScopeWhere(user);
    const where = { deletedAt: null, ...scope };

    const stages = await prisma.pipelineStage.findMany({ orderBy: { orderIndex: 'asc' } });
    const grouped = await prisma.deal.groupBy({
      by: ['pipelineStageId'],
      where,
      _sum: { value: true },
      _count: { _all: true },
    });
    const byStage = stages.map((s) => {
      const g = grouped.find((x) => x.pipelineStageId === s.id);
      return { stageId: s.id, stageName: s.name, color: s.color, count: g?._count._all ?? 0, value: Number(g?._sum.value ?? 0) };
    });

    const agg = await prisma.deal.aggregate({ where, _sum: { value: true }, _avg: { value: true }, _count: { _all: true } });
    const totalPipelineValue = Number(agg._sum.value ?? 0);
    const avgDealSize = agg._count._all ? Number(agg._avg.value ?? 0) : 0;

    // weighted forecast = sum(value * probability/100)
    const deals = await prisma.deal.findMany({ where, select: { value: true, probability: true } });
    const weightedForecast = deals.reduce((acc, d) => acc + Number(d.value) * (d.probability / 100), 0);

    const wonStage = stages.find((s) => /won/i.test(s.name));
    const lostStage = stages.find((s) => /lost/i.test(s.name));
    const dealsWon = wonStage ? byStage.find((b) => b.stageId === wonStage.id)?.count ?? 0 : 0;
    const dealsLost = lostStage ? byStage.find((b) => b.stageId === lostStage.id)?.count ?? 0 : 0;

    return { totalPipelineValue, weightedForecast, avgDealSize, dealsWon, dealsLost, byStage };
  },

  async activity(user: AuthUser, days = 30) {
    const scope = await ownerScopeWhere(user);
    const ownerIds = scope.ownerId?.in;

    const tasksCompleted = await prisma.task.count({
      where: { status: 'COMPLETED', deletedAt: null, ...(ownerIds ? { assignedToId: { in: ownerIds } } : {}) },
    });
    const newLeads = await prisma.contact.count({
      where: { status: 'LEAD', deletedAt: null, ...(ownerIds ? { ownerId: { in: ownerIds } } : {}) },
    });

    // activities per day for the last `days` days (deterministic, raw SQL)
    const rows = await prisma.$queryRawUnsafe<{ day: string; count: bigint }[]>(
      `SELECT to_char(date_trunc('day', "createdAt"), 'YYYY-MM-DD') AS day, count(*)::bigint AS count
       FROM "ActivityLog"
       WHERE "createdAt" >= now() - ($1 || ' days')::interval
       GROUP BY 1 ORDER BY 1`,
      String(days),
    );
    const timeline = rows.map((r) => ({ day: r.day, count: Number(r.count) }));
    return { tasksCompleted, newLeads, timeline };
  },
};
```

- [ ] **Step 4: Run — expect PASS.**

- [ ] **Step 5: Create `reports.controller.ts`**

```ts
import { RequestHandler } from 'express';
import { reportService } from './reports.service';

export const reportController = {
  salesSummary: (async (req, res) => res.json(await reportService.salesSummary(req.user!))) as RequestHandler,
  activity: (async (req, res) => res.json(await reportService.activity(req.user!, Number(req.query.days ?? 30)))) as RequestHandler,
};
```

- [ ] **Step 6: Create `reports.routes.ts`**

```ts
import { Router } from 'express';
import { reportController } from './reports.controller';
import { authenticate } from '../../middleware/authenticate';
import { ah } from '../../lib/asyncHandler';

export const reportRoutes = Router();
reportRoutes.use(authenticate);
reportRoutes.get('/sales-summary', ah(reportController.salesSummary));
reportRoutes.get('/activity', ah(reportController.activity));
```

- [ ] **Step 7: Mount in `routes.ts`** as `apiRouter.use('/reports', reportRoutes);`. Commit.

```bash
git add server/src/modules/reports server/src/routes.ts
git commit -m "feat(server): sales-summary and activity reports via prisma aggregates"
```

---

## Task 1.22: Users module (admin)

**Files:**
- Create: `server/src/modules/users/users.schemas.ts`, `users.service.ts`, `users.controller.ts`, `users.routes.ts`
- Test: `server/src/modules/users/users.service.test.ts`
- Modify: `server/src/routes.ts`

- [ ] **Step 1: Write failing test**

```ts
import { describe, it, expect } from 'vitest';
import { makeUser } from '../../test/factories';
import { userService } from './users.service';

describe('userService', () => {
  it('lists users without password hashes', async () => {
    await makeUser();
    const res = await userService.list({ page: 1, pageSize: 20 });
    expect((res.data[0] as any).passwordHash).toBeUndefined();
  });
  it('updates a user role and active flag', async () => {
    const u = await makeUser({ role: 'SALES_REP' });
    const updated = await userService.update(u.id, { role: 'MANAGER', isActive: false });
    expect(updated.role).toBe('MANAGER');
    expect(updated.isActive).toBe(false);
  });
});
```

- [ ] **Step 2: Run — expect FAIL.**

- [ ] **Step 3: Create `users.schemas.ts`**

```ts
import { z } from 'zod';
export const listUsersQuery = z.object({
  q: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(50),
});
export const updateUserSchema = z.object({
  fullName: z.string().min(1).optional(),
  role: z.enum(['ADMIN', 'MANAGER', 'SALES_REP']).optional(),
  isActive: z.boolean().optional(),
  managerId: z.string().uuid().nullable().optional(),
  avatarUrl: z.string().optional(),
});
export const idParam = z.object({ id: z.string().uuid() });
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type ListUsersQuery = z.infer<typeof listUsersQuery>;
```

- [ ] **Step 4: Create `users.service.ts`**

```ts
import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import type { UpdateUserInput, ListUsersQuery } from './users.schemas';

const publicSelect = {
  id: true, email: true, fullName: true, avatarUrl: true, role: true, isActive: true, managerId: true, createdAt: true,
} satisfies Prisma.UserSelect;

export const userService = {
  async list(query: ListUsersQuery) {
    const where: Prisma.UserWhereInput = {};
    if (query.q) where.OR = [{ fullName: { contains: query.q, mode: 'insensitive' } }, { email: { contains: query.q, mode: 'insensitive' } }];
    const [total, data] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({ where, select: publicSelect, orderBy: { fullName: 'asc' }, skip: (query.page - 1) * query.pageSize, take: query.pageSize }),
    ]);
    return { data, meta: { page: query.page, pageSize: query.pageSize, total } };
  },
  update(id: string, input: UpdateUserInput) {
    return prisma.user.update({ where: { id }, data: input, select: publicSelect });
  },
};
```

- [ ] **Step 5: Create `users.controller.ts`**

```ts
import { RequestHandler } from 'express';
import { userService } from './users.service';

export const userController = {
  list: (async (req, res) => res.json(await userService.list(req.query as any))) as RequestHandler,
  update: (async (req, res) => res.json(await userService.update(req.params.id, req.body))) as RequestHandler,
};
```

- [ ] **Step 6: Create `users.routes.ts`** (admin-only)

```ts
import { Router } from 'express';
import { userController } from './users.controller';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { validate } from '../../middleware/validate';
import { ah } from '../../lib/asyncHandler';
import { listUsersQuery, updateUserSchema, idParam } from './users.schemas';

export const userRoutes = Router();
userRoutes.use(authenticate);
// list is available to ADMIN and MANAGER (needed for assignment dropdowns)
userRoutes.get('/', authorize('ADMIN', 'MANAGER'), validate({ query: listUsersQuery }), ah(userController.list));
userRoutes.patch('/:id', authorize('ADMIN'), validate({ params: idParam, body: updateUserSchema }), ah(userController.update));
```

- [ ] **Step 7: Mount in `routes.ts`** as `apiRouter.use('/users', userRoutes);`. Run tests — expect PASS. Commit.

```bash
cd server && npx vitest run src/modules/users
git add server/src/modules/users server/src/routes.ts
git commit -m "feat(server): admin users list + role/active management"
```

---

## Task 1.23: File upload (multer) — contact avatar

**Files:**
- Create: `server/src/middleware/upload.ts`, `server/src/modules/contacts/upload.controller.ts`
- Modify: `server/src/modules/contacts/contacts.routes.ts`

- [ ] **Step 1: Create `server/src/middleware/upload.ts`**

```ts
import multer from 'multer';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { env } from '../config/env';
import { ApiError } from '../lib/ApiError';

const storage = multer.diskStorage({
  destination: path.resolve(process.cwd(), env.UPLOAD_DIR),
  filename: (_req, file, cb) => cb(null, `${randomUUID()}${path.extname(file.originalname)}`),
});

export const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (_req, file, cb) => {
    if (/^image\/(png|jpe?g|webp|gif)$/.test(file.mimetype)) cb(null, true);
    else cb(ApiError.badRequest('Only image uploads are allowed'));
  },
});
```

- [ ] **Step 2: Create `server/src/modules/contacts/upload.controller.ts`**

```ts
import { RequestHandler } from 'express';
import { prisma } from '../../config/prisma';
import { ApiError } from '../../lib/ApiError';
import { assertCanAccessOwned } from '../../lib/scope';

export const uploadAvatar: RequestHandler = async (req, res) => {
  if (!req.file) throw ApiError.badRequest('No file uploaded');
  const contact = await prisma.contact.findFirst({ where: { id: req.params.id, deletedAt: null } });
  if (!contact) throw ApiError.notFound('Contact not found');
  await assertCanAccessOwned(req.user!, contact.ownerId);
  const avatarUrl = `/uploads/${req.file.filename}`;
  const updated = await prisma.contact.update({ where: { id: contact.id }, data: { customFields: { ...(contact.customFields as object), avatarUrl } } });
  res.json({ avatarUrl, contact: updated });
};
```

> Contacts have no dedicated `avatarUrl` column in the spec, so the uploaded path is stored under `customFields.avatarUrl`. (User has its own `avatarUrl` column if you later add user avatar upload.)

- [ ] **Step 3: Add route to `contacts.routes.ts`** (append, with the multer middleware)

```ts
import { upload } from '../../middleware/upload';
import { uploadAvatar } from './upload.controller';
import { ah } from '../../lib/asyncHandler';
// ...existing routes...
contactRoutes.post('/:id/avatar', validate({ params: idParam }), upload.single('file'), ah(uploadAvatar));
```

- [ ] **Step 4: Manual smoke test** (server running, valid token + contact id):

Run: `curl -s -X POST localhost:4000/api/v1/contacts/<id>/avatar -H "Authorization: Bearer <token>" -F file=@/path/to/img.png`
Expected: JSON with `avatarUrl` starting `/uploads/`. Commit.

```bash
git add server/src/middleware/upload.ts server/src/modules/contacts/upload.controller.ts server/src/modules/contacts/contacts.routes.ts
git commit -m "feat(server): multer avatar upload for contacts"
```

---

## Task 1.24: Full backend test sweep + typecheck

- [ ] **Step 1: Run the whole server test suite**

Run: `cd server && npm test`
Expected: all suites PASS.

- [ ] **Step 2: Typecheck the build**

Run: `cd server && npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit any fixes, then tag the milestone**

```bash
git add -A
git commit -m "chore(server): phase 1 backend foundation complete" --allow-empty
```

---

## Phase 1 Self-Review (coverage)

- ✅ All 9 spec models + enums + relations + indexes (Task 1.3); tsvector + GIN (1.4).
- ✅ Auth: register(admin)/login/refresh/logout, `authenticate`, `authorize`, bcrypt, refresh blacklist (1.6–1.12).
- ✅ CRUD: contacts(search/pagination/filters/soft-delete/detail), companies, deals(+stage move), stages(+reorder/delete), tasks, comments, activity timeline, reports, users (1.14–1.22).
- ✅ Thin controllers → service layer everywhere.
- ✅ Zod validation middleware + global error handler (1.8).
- ✅ Activity logging woven into contact/deal/task services (1.10, 1.14, 1.17, 1.18).
- ✅ Multer upload served at `/uploads` (1.23, app static in 1.12).
- ⏭ Socket emission hooks are added in Plan 02 (service methods get an `emit*` call appended there).
