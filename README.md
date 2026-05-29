# NovaCRM

A sales CRM (contacts, companies, deals kanban, tasks, activity logs, comments) built on the **PERN** stack with TypeScript, JWT auth + RBAC, and real-time updates via Socket.IO. Runs **locally without Docker** for the app itself.

## Tech Stack

**Server:** Node ≥ 20, Express, TypeScript, Prisma, PostgreSQL 16, Zod, bcrypt, jsonwebtoken, Socket.IO, Vitest + Supertest.

**Client:** React 18, Vite, TailwindCSS, React Router v6, TanStack React Query, Zustand, Recharts, @hello-pangea/dnd, react-hook-form + zod, date-fns, axios, Vitest + Testing Library.

**Architecture:** A monorepo with `/server` (Express + Prisma + PostgreSQL + Socket.IO) and `/client` (Vite + React 18 + Tailwind). Controllers are thin and delegate to a service layer; services own business logic, emit socket events, and write activity logs. The frontend uses React Query for all server state, Zustand only for global UI/auth state, and a `useSocket` hook to push real-time events into the React Query cache.

## Prerequisites

- Node ≥ 20, npm ≥ 10.
- A running PostgreSQL 16 server reachable on `localhost:5432`.
- (Optional) Redis on `localhost:6379` — leave `REDIS_URL` unset to use in-memory fallbacks.

> **Optional / skipped:** Docker, Nginx, and a Dockerized app deployment are intentionally out of scope — run everything locally with `npm run dev`. Redis is optional: refresh-token blacklisting and Socket.IO presence use an in-memory store by default, with a Redis-backed implementation auto-enabled only if `REDIS_URL` is set.

## Local PostgreSQL setup

This project's local Postgres runs in a Docker container exposing `postgres:postgres@localhost:5432` (Docker is used only for the database, not the app). Bring it up however you prefer, e.g.:

```bash
docker run -d --name novacrm-pg \
  -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres \
  -p 5432:5432 postgres:16
```

Create the application and test databases:

```bash
docker exec -it novacrm-pg psql -U postgres -c "CREATE DATABASE novacrm;"
docker exec -it novacrm-pg psql -U postgres -c "CREATE DATABASE novacrm_test;"
```

`prisma migrate` provisions the schema (including required extensions, tsvector + GIN indexes) into each database.

## Environment files

Both `.env` files are gitignored; copy from the `.env.example` templates and adjust as needed.

### `server/.env`
```dotenv
NODE_ENV=development
PORT=4000
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/novacrm?schema=public
JWT_ACCESS_SECRET=dev-access-secret-change-me
JWT_REFRESH_SECRET=dev-refresh-secret-change-me
ACCESS_TOKEN_TTL=15m
REFRESH_TOKEN_TTL=7d
CLIENT_ORIGIN=http://localhost:5173
# Optional — leave unset to use in-memory fallbacks
REDIS_URL=
UPLOAD_DIR=uploads
```

Tests use `server/.env.test`, which points `DATABASE_URL` at the separate `novacrm_test` database:
```dotenv
NODE_ENV=test
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/novacrm_test?schema=public
JWT_ACCESS_SECRET=test-access-secret
JWT_REFRESH_SECRET=test-refresh-secret
REDIS_URL=
```

### `client/.env`
```dotenv
VITE_API_URL=http://localhost:4000/api/v1
VITE_SOCKET_URL=http://localhost:4000
```

## Install, migrate, seed, and run

```bash
# terminal 1 — backend
cd server
npm install
npx prisma migrate dev   # apply migrations to novacrm
npm run seed             # seed admin user + default pipeline stages
npm run dev              # http://localhost:4000

# terminal 2 — frontend
cd client
npm install
npm run dev              # http://localhost:5173
```

### Default admin credentials

The seed creates an admin account:

- **Email:** `admin@novacrm.dev`
- **Password:** `Admin123!`

## Tests

```bash
# server (Vitest + Supertest against novacrm_test)
cd server && npx vitest run && npx tsc --noEmit

# client (typecheck + build + Vitest)
cd client && npx tsc -b && npm run build && npx vitest run
```

## Features

- **Auth & RBAC:** JWT access + refresh tokens, register/login/refresh/logout, `ADMIN` (all records) / `MANAGER` (self + direct reports) / `SALES_REP` (own records) scoping.
- **CRM core:** Contacts, Companies, Deals (kanban with drag-and-drop + optimistic updates), pipeline stages, Tasks (list + calendar), Comments, Activity logs, Reports/dashboard charts.
- **Custom fields:** Admin-defined JSONB field definitions per entity, rendered dynamically in forms and persisted under each entity's `customFields`.
- **Admin area:** user management (search, change role, toggle active), create user, custom-fields editor.
- **Real-time:** Socket.IO with JWT handshake auth; `deal:updated`, `task:assigned`, and `comment:new` events are pushed into the React Query cache live (kanban board syncs, comment threads refresh) with toast notifications.
