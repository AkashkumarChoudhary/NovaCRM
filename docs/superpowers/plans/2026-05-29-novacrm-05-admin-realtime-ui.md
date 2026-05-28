# NovaCRM — Phases 5 & 6: Admin/Settings + Real-Time UI

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development or superpowers:executing-plans. Complete Plans 01–04 first. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Build the Admin area (user management + register, custom-fields config) and wire the frontend into Socket.IO so `deal:updated`, `task:assigned`, and `comment:new` events update the React Query cache live and raise toasts.

**Architecture:** A backend `settings` module stores custom-field definitions as a JSONB blob under a fixed key; forms read those definitions to render extra inputs and persist values into each entity's `customFields`. On the client, a `useSocket` hook owns one authenticated socket connection and registers cache-sync + toast handlers via React Query's `queryClient`.

**Tech Stack:** Prisma (Setting model from Plan 01), socket.io-client, React Query v5, Zustand.

---

## Task 5.1: Backend settings module (custom-fields config)

**Files:**
- Create: `server/src/modules/settings/settings.schemas.ts`, `settings.service.ts`, `settings.controller.ts`, `settings.routes.ts`
- Test: `server/src/modules/settings/settings.service.test.ts`
- Modify: `server/src/routes.ts`

- [ ] **Step 1: Write failing test `settings.service.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { settingsService } from './settings.service';

describe('settingsService customFields', () => {
  it('returns an empty config by default', async () => {
    const cfg = await settingsService.getCustomFields();
    expect(cfg).toEqual({ contact: [], company: [], deal: [] });
  });
  it('saves and reads back a custom-fields config', async () => {
    await settingsService.setCustomFields({
      contact: [{ key: 'linkedin', label: 'LinkedIn', type: 'text' }],
      company: [], deal: [],
    });
    const cfg = await settingsService.getCustomFields();
    expect(cfg.contact[0].key).toBe('linkedin');
  });
});
```

- [ ] **Step 2: Run — expect FAIL.**

- [ ] **Step 3: Create `settings.schemas.ts`**

```ts
import { z } from 'zod';

export const customFieldDef = z.object({
  key: z.string().min(1).regex(/^[a-zA-Z0-9_]+$/, 'Use letters, numbers, underscore'),
  label: z.string().min(1),
  type: z.enum(['text', 'number', 'date', 'select']),
  options: z.array(z.string()).optional(), // for select
});

export const customFieldsConfig = z.object({
  contact: z.array(customFieldDef).default([]),
  company: z.array(customFieldDef).default([]),
  deal: z.array(customFieldDef).default([]),
});

export type CustomFieldDef = z.infer<typeof customFieldDef>;
export type CustomFieldsConfig = z.infer<typeof customFieldsConfig>;
```

- [ ] **Step 4: Create `settings.service.ts`**

```ts
import { prisma } from '../../config/prisma';
import { customFieldsConfig, CustomFieldsConfig } from './settings.schemas';

const KEY = 'customFields';
const EMPTY: CustomFieldsConfig = { contact: [], company: [], deal: [] };

export const settingsService = {
  async getCustomFields(): Promise<CustomFieldsConfig> {
    const row = await prisma.setting.findUnique({ where: { key: KEY } });
    if (!row) return EMPTY;
    return customFieldsConfig.parse(row.value);
  },
  async setCustomFields(config: CustomFieldsConfig): Promise<CustomFieldsConfig> {
    const value = customFieldsConfig.parse(config);
    await prisma.setting.upsert({ where: { key: KEY }, update: { value }, create: { key: KEY, value } });
    return value;
  },
};
```

- [ ] **Step 5: Run — expect PASS.**

- [ ] **Step 6: Create `settings.controller.ts`**

```ts
import { RequestHandler } from 'express';
import { settingsService } from './settings.service';

export const settingsController = {
  getCustomFields: (async (_req, res) => res.json(await settingsService.getCustomFields())) as RequestHandler,
  setCustomFields: (async (req, res) => res.json(await settingsService.setCustomFields(req.body))) as RequestHandler,
};
```

- [ ] **Step 7: Create `settings.routes.ts`**

```ts
import { Router } from 'express';
import { settingsController } from './settings.controller';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { validate } from '../../middleware/validate';
import { ah } from '../../lib/asyncHandler';
import { customFieldsConfig } from './settings.schemas';

export const settingsRoutes = Router();
settingsRoutes.use(authenticate);
settingsRoutes.get('/custom-fields', ah(settingsController.getCustomFields));
settingsRoutes.put('/custom-fields', authorize('ADMIN'), validate({ body: customFieldsConfig }), ah(settingsController.setCustomFields));
```

- [ ] **Step 8: Mount in `routes.ts`** as `apiRouter.use('/settings', settingsRoutes);`. Commit.

```bash
cd server && npx vitest run src/modules/settings
git add server/src/modules/settings server/src/routes.ts
git commit -m "feat(server): settings module for custom-field definitions"
```

---

## Task 5.2: Client — users admin + register, custom-fields admin

**Files:**
- Create: `client/src/features/admin/api.ts`, `hooks.ts`, `UsersAdminPage.tsx`, `CustomFieldsPage.tsx`
- Modify (replace placeholder): `client/src/features/admin/AdminPage.tsx`

- [ ] **Step 1: Create `client/src/features/admin/api.ts`**

```ts
import { api } from '@/lib/api';
import type { User, Paginated, Role } from '@/types';

export interface CustomFieldDef { key: string; label: string; type: 'text' | 'number' | 'date' | 'select'; options?: string[]; }
export interface CustomFieldsConfig { contact: CustomFieldDef[]; company: CustomFieldDef[]; deal: CustomFieldDef[]; }

export const adminApi = {
  listUsers: (q?: string) => api.get<Paginated<User>>('/users', { params: { q } }).then((r) => r.data),
  updateUser: (id: string, input: Partial<Pick<User, 'role' | 'isActive' | 'fullName' | 'managerId'>>) =>
    api.patch<User>(`/users/${id}`, input).then((r) => r.data),
  getCustomFields: () => api.get<CustomFieldsConfig>('/settings/custom-fields').then((r) => r.data),
  setCustomFields: (config: CustomFieldsConfig) => api.put<CustomFieldsConfig>('/settings/custom-fields', config).then((r) => r.data),
};
export type { Role };
```

- [ ] **Step 2: Create `client/src/features/admin/hooks.ts`**

```ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi, CustomFieldsConfig } from './api';
import type { User } from '@/types';

export function useUsers(q?: string) {
  return useQuery({ queryKey: ['users', q ?? ''], queryFn: () => adminApi.listUsers(q) });
}
export function useUpdateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<User> }) => adminApi.updateUser(id, input as any),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  });
}
export function useCustomFields() {
  return useQuery({ queryKey: ['custom-fields'], queryFn: () => adminApi.getCustomFields() });
}
export function useSaveCustomFields() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (config: CustomFieldsConfig) => adminApi.setCustomFields(config),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['custom-fields'] }),
  });
}
```

- [ ] **Step 3: Create `client/src/features/admin/UsersAdminPage.tsx`**

```tsx
import { useState } from 'react';
import { useUsers, useUpdateUser } from './hooks';
import { Table, THead, TR, TH, TD } from '@/components/ui/Table';
import { Badge } from '@/components/ui/Badge';
import { Spinner } from '@/components/ui/Spinner';
import type { Role } from '@/types';

const ROLES: Role[] = ['ADMIN', 'MANAGER', 'SALES_REP'];

export function UsersAdminPage() {
  const [q, setQ] = useState('');
  const { data, isLoading } = useUsers(q || undefined);
  const update = useUpdateUser();

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Users</h2>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search users…"
        className="w-64 rounded-md border border-slate-300 px-3 py-2 text-sm" />
      {isLoading ? <Spinner /> : (
        <Table>
          <THead><TR><TH>Name</TH><TH>Email</TH><TH>Role</TH><TH>Status</TH></TR></THead>
          <tbody>
            {data?.data.map((u) => (
              <TR key={u.id}>
                <TD>{u.fullName}</TD>
                <TD>{u.email}</TD>
                <TD>
                  <select value={u.role} onChange={(e) => update.mutate({ id: u.id, input: { role: e.target.value as Role } })}
                    className="rounded border border-slate-300 px-2 py-1 text-xs">
                    {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </TD>
                <TD>
                  <button onClick={() => update.mutate({ id: u.id, input: { isActive: !u.isActive } })}>
                    <Badge tone={u.isActive ? 'green' : 'gray'}>{u.isActive ? 'Active' : 'Inactive'}</Badge>
                  </button>
                </TD>
              </TR>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Create `client/src/features/admin/CustomFieldsPage.tsx`**

```tsx
import { useEffect, useState } from 'react';
import { useCustomFields, useSaveCustomFields } from './hooks';
import type { CustomFieldDef, CustomFieldsConfig } from './api';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Spinner } from '@/components/ui/Spinner';
import { useToastStore } from '@/store/toastStore';

type Entity = keyof CustomFieldsConfig;
const ENTITIES: Entity[] = ['contact', 'company', 'deal'];

export function CustomFieldsPage() {
  const { data, isLoading } = useCustomFields();
  const save = useSaveCustomFields();
  const push = useToastStore((s) => s.push);
  const [config, setConfig] = useState<CustomFieldsConfig>({ contact: [], company: [], deal: [] });

  useEffect(() => { if (data) setConfig(data); }, [data]);

  const addField = (e: Entity) =>
    setConfig((c) => ({ ...c, [e]: [...c[e], { key: '', label: '', type: 'text' } as CustomFieldDef] }));
  const updateField = (e: Entity, i: number, patch: Partial<CustomFieldDef>) =>
    setConfig((c) => ({ ...c, [e]: c[e].map((f, idx) => (idx === i ? { ...f, ...patch } : f)) }));
  const removeField = (e: Entity, i: number) =>
    setConfig((c) => ({ ...c, [e]: c[e].filter((_, idx) => idx !== i) }));

  if (isLoading) return <Spinner />;
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Custom fields</h2>
        <Button loading={save.isPending} onClick={async () => { await save.mutateAsync(config); push('Custom fields saved', 'success'); }}>Save</Button>
      </div>
      {ENTITIES.map((e) => (
        <div key={e} className="rounded-lg border bg-white p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-medium capitalize">{e}</h3>
            <Button size="sm" variant="secondary" onClick={() => addField(e)}>+ Add field</Button>
          </div>
          <div className="space-y-2">
            {config[e].map((f, i) => (
              <div key={i} className="flex items-end gap-2">
                <Input label="Key" value={f.key} onChange={(ev) => updateField(e, i, { key: ev.target.value })} />
                <Input label="Label" value={f.label} onChange={(ev) => updateField(e, i, { label: ev.target.value })} />
                <div className="flex flex-col gap-1">
                  <label className="text-sm font-medium text-slate-700">Type</label>
                  <select value={f.type} onChange={(ev) => updateField(e, i, { type: ev.target.value as CustomFieldDef['type'] })}
                    className="rounded-md border border-slate-300 px-3 py-2 text-sm">
                    {['text', 'number', 'date', 'select'].map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <Button size="sm" variant="danger" onClick={() => removeField(e, i)}>✕</Button>
              </div>
            ))}
            {config[e].length === 0 && <p className="text-sm text-slate-400">No custom fields.</p>}
          </div>
        </div>
      ))}
    </div>
  );
}
```

- [ ] **Step 5: Replace `client/src/features/admin/AdminPage.tsx`** (tabs: Users / New user / Custom fields)

```tsx
import { NavLink, Routes, Route, Navigate } from 'react-router-dom';
import { UsersAdminPage } from './UsersAdminPage';
import { CustomFieldsPage } from './CustomFieldsPage';
import { RegisterPage } from '@/features/auth/RegisterPage';
import { cn } from '@/lib/cn';

const tabs = [
  { to: '/admin/users', label: 'Users' },
  { to: '/admin/new-user', label: 'New user' },
  { to: '/admin/custom-fields', label: 'Custom fields' },
];

export function AdminPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Admin</h1>
      <nav className="flex gap-2 border-b">
        {tabs.map((t) => (
          <NavLink key={t.to} to={t.to}
            className={({ isActive }) => cn('px-3 py-2 text-sm font-medium', isActive ? 'border-b-2 border-brand-600 text-brand-700' : 'text-slate-500')}>
            {t.label}
          </NavLink>
        ))}
      </nav>
      <Routes>
        <Route index element={<Navigate to="users" replace />} />
        <Route path="users" element={<UsersAdminPage />} />
        <Route path="new-user" element={<RegisterPage />} />
        <Route path="custom-fields" element={<CustomFieldsPage />} />
      </Routes>
    </div>
  );
}
```

> The route in `App.tsx` is already `admin/*` (Plan 03, Task 3.10), so nested admin routes resolve.

- [ ] **Step 6: Verify** — as admin, open Admin → Users (change a role, toggle active), New user (creates a user), Custom fields (add a field, save). Commit.

```bash
git add client/src/features/admin
git commit -m "feat(client): admin users management, register tab, and custom-fields editor"
```

---

## Task 5.3: Render custom fields dynamically in forms

**Files:**
- Create: `client/src/components/CustomFieldsInputs.tsx`
- Modify: `client/src/features/contacts/ContactForm.tsx` (wire in extra fields)

- [ ] **Step 1: Create `client/src/components/CustomFieldsInputs.tsx`**

```tsx
import { useCustomFields } from '@/features/admin/hooks';
import { Input } from '@/components/ui/Input';

type Entity = 'contact' | 'company' | 'deal';

export function CustomFieldsInputs({ entity, values, onChange }: {
  entity: Entity;
  values: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
}) {
  const { data } = useCustomFields();
  const defs = data?.[entity] ?? [];
  if (defs.length === 0) return null;
  return (
    <div className="space-y-3 border-t pt-3">
      <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-400">Custom fields</h4>
      {defs.map((f) => (
        <div key={f.key}>
          {f.type === 'select' ? (
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-slate-700">{f.label}</label>
              <select value={String(values[f.key] ?? '')} onChange={(e) => onChange({ ...values, [f.key]: e.target.value })}
                className="rounded-md border border-slate-300 px-3 py-2 text-sm">
                <option value="">—</option>
                {(f.options ?? []).map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
          ) : (
            <Input label={f.label} type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text'}
              value={String(values[f.key] ?? '')}
              onChange={(e) => onChange({ ...values, [f.key]: f.type === 'number' ? Number(e.target.value) : e.target.value })} />
          )}
        </div>
      ))}
    </div>
  );
}
```

- [ ] **Step 2: Wire into `ContactForm.tsx`** — add local custom-field state and include it on submit:

```tsx
// add imports
import { useState } from 'react';
import { CustomFieldsInputs } from '@/components/CustomFieldsInputs';
// inside the component, before the return:
const [custom, setCustom] = useState<Record<string, unknown>>((initial?.customFields as Record<string, unknown>) ?? {});
// change the submit handler to include customFields:
const submit = handleSubmit((data) =>
  onSubmit({ ...data, email: data.email || undefined, customFields: custom } as ContactInput),
);
// add before the submit Button in the JSX:
<CustomFieldsInputs entity="contact" values={custom} onChange={setCustom} />
```

- [ ] **Step 3: Verify** — define a contact custom field in Admin, then create/edit a contact and confirm the field appears and persists (stored under `customFields`). Commit.

```bash
git add client/src/components/CustomFieldsInputs.tsx client/src/features/contacts/ContactForm.tsx
git commit -m "feat(client): dynamic custom-field inputs driven by admin config"
```

---

## Task 6.1: Client socket connection + useSocket hook

**Files:**
- Create: `client/src/lib/socket.ts`, `client/src/hooks/useSocket.ts`

- [ ] **Step 1: Create `client/src/lib/socket.ts`**

```ts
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
```

- [ ] **Step 2: Create `client/src/hooks/useSocket.ts`**

```ts
import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { connectSocket, disconnectSocket, getSocket } from '@/lib/socket';
import { useAuthStore } from '@/store/authStore';
import { useToastStore } from '@/store/toastStore';
import type { Deal, Task, Comment } from '@/types';
import type { Paginated } from '@/types';

/** Mount once (in App). Manages the socket lifecycle and pushes events into the query cache. */
export function useSocket() {
  const token = useAuthStore((s) => s.accessToken);
  const userId = useAuthStore((s) => s.user?.id);
  const qc = useQueryClient();
  const push = useToastStore((s) => s.push);

  useEffect(() => {
    if (!token) { disconnectSocket(); return; }
    const socket = connectSocket(token);

    const onDealUpdated = (deal: Deal) => {
      // patch the full-board list cache (key ['deals', {}]) if present
      const prev = qc.getQueryData<Paginated<Deal>>(['deals', {}]);
      if (prev) {
        const exists = prev.data.some((d) => d.id === deal.id);
        qc.setQueryData<Paginated<Deal>>(['deals', {}], {
          ...prev,
          data: exists ? prev.data.map((d) => (d.id === deal.id ? { ...d, ...deal } : d)) : [deal, ...prev.data],
        });
      }
      qc.invalidateQueries({ queryKey: ['deal', deal.id] });
    };

    const onTaskAssigned = (task: Task) => {
      qc.invalidateQueries({ queryKey: ['tasks'] });
      // only toast if it's assigned to me (server targets my room, but guard anyway)
      if (task.assignedToId === userId) push(`New task assigned: ${task.title}`, 'info');
    };

    const onCommentNew = (comment: Comment) => {
      qc.invalidateQueries({ queryKey: ['comments', comment.entityType, comment.entityId] });
      if (comment.userId !== userId) push('New comment added', 'info');
    };

    socket.on('deal:updated', onDealUpdated);
    socket.on('task:assigned', onTaskAssigned);
    socket.on('comment:new', onCommentNew);

    return () => {
      socket.off('deal:updated', onDealUpdated);
      socket.off('task:assigned', onTaskAssigned);
      socket.off('comment:new', onCommentNew);
    };
  }, [token, userId, qc, push]);
}
```

- [ ] **Step 3: Mount `useSocket()` in `App.tsx`** — call it inside the `App` component (after `useBootstrapAuth`):

```tsx
import { useSocket } from '@/hooks/useSocket';
// inside App(), after `const ready = useBootstrapAuth();`
useSocket();
```

- [ ] **Step 4: Disconnect the socket on logout** — in `client/src/features/auth/hooks.ts`, update `useLogout` to also call `disconnectSocket`:

```ts
import { disconnectSocket } from '@/lib/socket';
// in useLogout onSettled:
onSettled: () => { clear(); queryClient.clear(); disconnectSocket(); },
```

- [ ] **Step 5: Commit**

```bash
git add client/src/lib/socket.ts client/src/hooks/useSocket.ts client/src/App.tsx client/src/features/auth/hooks.ts
git commit -m "feat(client): useSocket hook syncing socket events into react-query cache + toasts"
```

---

## Task 6.2: Live kanban + comment thread verification

**Files:** none new — manual + small guard.

- [ ] **Step 1: Two-session real-time test**

With backend + client running, open the app in two browsers logged in as two different users (create a second user via Admin → New user).
- In session A, drag a deal to a new stage → session B's kanban reflects the move within ~1s (via `deal:updated`).
- In session A, post a comment on a contact open in both → session B's thread updates and shows a toast.
- Assign a task to user B → user B sees a "New task assigned" toast.

- [ ] **Step 2: Guard against echo flicker on the dragging client**

In `useSocket.ts` `onDealUpdated`, the optimistic move already set the cache; merging the server payload is idempotent, so no extra work needed. Confirm no flicker; if the dragging client briefly snaps back, ensure `useMoveStage.onSettled` invalidation and the socket merge agree (both set the same `pipelineStageId`). No code change expected.

- [ ] **Step 3: Commit (docs only, if any notes added)** — otherwise skip.

---

## Task 6.3: Final full-stack verification

- [ ] **Step 1: Backend suite + typecheck**

Run: `cd server && npm test && npx tsc --noEmit`
Expected: all PASS, no type errors.

- [ ] **Step 2: Client build + tests**

Run: `cd client && npx tsc -b && npm run build && npm test`
Expected: build + tests PASS.

- [ ] **Step 3: Manual smoke of the full flow**

With both servers running and DB seeded:
1. Login as admin → dashboard shows charts.
2. Create company → contact (linked) → deal in pipeline.
3. Drag deal across stages (live sync + activity logged).
4. Create + complete a task.
5. Add comments; see activity feed update.
6. Admin: add a user, change role, define a custom field, see it in the contact form.

- [ ] **Step 4: Write the README**

Create `README.md` at repo root documenting: stack, prerequisites, local Postgres setup, `.env` files, install/migrate/seed/run commands for `server` and `client`, default admin credentials, and the note that Redis/Docker are optional/skipped. (Reuse the "Local Setup" section from `2026-05-29-novacrm-00-overview.md`.)

- [ ] **Step 5: Commit**

```bash
git add README.md
git commit -m "docs: project README with local (non-docker) setup"
```

---

## Phases 5 & 6 Self-Review

- ✅ Admin user management: list, search, change role, toggle active (5.2).
- ✅ Register (admin only) reachable from Admin → New user (5.2; page from Plan 03).
- ✅ Custom fields: admin editor saving a JSONB config (5.1 backend, 5.2 UI), dynamically rendered in forms and persisted to entity `customFields` (5.3).
- ✅ `useSocket` hook manages one authenticated connection (6.1).
- ✅ Socket events update React Query cache directly: `deal:updated` patches the board + invalidates the deal; `comment:new` refreshes the thread; `task:assigned` refreshes tasks (6.1).
- ✅ Toasts for `task:assigned` and `comment:new` (6.1).
- ✅ Final full-stack verification + README (6.3).

---

## Cross-Plan Final Coverage Check (vs. original spec)

| Spec area | Where |
|-----------|-------|
| Prisma models, enums, relations, indexes, tsvector + GIN | Plan 01 (1.3–1.4) |
| JWT access+refresh, register/login/refresh/logout, authenticate/authorize, bcrypt, refresh blacklist | Plan 01 (1.6–1.12) |
| Contacts/Companies/Deals/Stages/Tasks/Comments/Activity/Reports/Users CRUD + RBAC | Plan 01 (1.14–1.22) |
| Thin controllers → services, Zod validation, global error handler | Plan 01 (throughout, 1.8) |
| Activity logging on create/update/delete/stage-change | Plan 01 (1.10, woven in services) |
| Multer upload served statically | Plan 01 (1.23) |
| Socket.IO + JWT socket auth + `deal:updated`/`task:assigned`/`comment:new`/`user:online` + presence + optional Redis adapter | Plan 02 |
| Vite/Tailwind, in-memory access token + cookie refresh + axios interceptor, DashboardLayout, ProtectedRoute, UI kit | Plan 03 |
| ContactList/Detail/Form, Companies, Deals kanban (dnd, optimistic, socket sync), DealDetail/Form, Tasks list/calendar/detail, Reports cards + charts, CommentThread, ActivityFeed | Plan 04 + Plan 05 (6.1 socket sync) |
| Admin users + custom fields | Plan 05 (5.1–5.3) |
| useSocket cache sync + toasts | Plan 05 (6.1) |
| TypeScript strict, React Query everywhere, Zustand only for UI/auth | enforced across Plans 03–05 |
| RBAC: ADMIN all / MANAGER team / SALES_REP own | Plan 01 (1.9 scope helper, applied per service) |
| No AI APIs — deterministic CRUD + aggregates + WebSockets | entire project |
| DevOps / Docker (Phase 7) | **dropped per user** — local run documented in Plan 00 + README (6.3) |
