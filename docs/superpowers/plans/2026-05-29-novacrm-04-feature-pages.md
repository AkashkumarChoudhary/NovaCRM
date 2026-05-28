# NovaCRM — Phase 4: Core Feature Pages

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development or superpowers:executing-plans. Complete Plans 01–03 first. These tasks replace the placeholder pages from Plan 03. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Build the Contacts, Companies, Deals (kanban + detail), Tasks, and Reports (dashboard) pages, plus reusable `CommentThread` and `ActivityFeed` components — all using React Query for data and the UI kit from Plan 03.

**Architecture:** Each feature folder owns an `api.ts` (typed axios calls) and `hooks.ts` (React Query `useQuery`/`useMutation` wrappers with cache-key conventions). Pages compose those hooks with UI-kit components. Mutations invalidate the relevant query keys; the kanban additionally does optimistic updates. Socket-driven cache sync is added in Plan 05.

**Tech Stack:** React Query v5, @hello-pangea/dnd, react-hook-form + zod, Recharts, date-fns.

---

## Query-Key Convention

Use stable array keys so invalidation is precise:
- Contacts: `['contacts', filters]`, `['contact', id]`
- Companies: `['companies', filters]`, `['company', id]`
- Deals: `['deals', filters]`, `['deal', id]`
- Stages: `['stages']`
- Tasks: `['tasks', filters]`
- Users: `['users']`
- Comments: `['comments', entityType, entityId]`
- Activity: `['activity', entityType, entityId]`
- Reports: `['report', 'sales-summary']`, `['report', 'activity', days]`

---

## Task 4.1: Contacts — api + hooks

**Files:**
- Create: `client/src/features/contacts/api.ts`, `client/src/features/contacts/hooks.ts`

- [ ] **Step 1: Create `client/src/features/contacts/api.ts`**

```ts
import { api } from '@/lib/api';
import type { Contact, Paginated, ActivityLog, Deal, Task } from '@/types';

export interface ContactFilters { q?: string; status?: string; ownerId?: string; page?: number; pageSize?: number; }
export interface ContactInput {
  firstName: string; lastName: string; email?: string; phone?: string; jobTitle?: string;
  companyId?: string; leadSource?: string; status?: string; notes?: string; ownerId?: string;
  customFields?: Record<string, unknown>;
}
export type ContactDetail = Contact & {
  deals: Deal[]; tasks: Task[]; activities: ActivityLog[];
  company?: { id: string; name: string } | null;
};

export const contactsApi = {
  list: (filters: ContactFilters) => api.get<Paginated<Contact>>('/contacts', { params: filters }).then((r) => r.data),
  get: (id: string) => api.get<ContactDetail>(`/contacts/${id}`).then((r) => r.data),
  create: (input: ContactInput) => api.post<Contact>('/contacts', input).then((r) => r.data),
  update: (id: string, input: Partial<ContactInput>) => api.patch<Contact>(`/contacts/${id}`, input).then((r) => r.data),
  remove: (id: string) => api.delete(`/contacts/${id}`).then(() => undefined),
};
```

- [ ] **Step 2: Create `client/src/features/contacts/hooks.ts`**

```ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { contactsApi, ContactFilters, ContactInput } from './api';

export function useContacts(filters: ContactFilters) {
  return useQuery({ queryKey: ['contacts', filters], queryFn: () => contactsApi.list(filters) });
}
export function useContact(id: string) {
  return useQuery({ queryKey: ['contact', id], queryFn: () => contactsApi.get(id), enabled: !!id });
}
export function useCreateContact() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: ContactInput) => contactsApi.create(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['contacts'] }),
  });
}
export function useUpdateContact(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Partial<ContactInput>) => contactsApi.update(id, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['contact', id] });
      qc.invalidateQueries({ queryKey: ['contacts'] });
    },
  });
}
export function useDeleteContact() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => contactsApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['contacts'] }),
  });
}
```

- [ ] **Step 3: Commit**

```bash
git add client/src/features/contacts/api.ts client/src/features/contacts/hooks.ts
git commit -m "feat(client): contacts api + react-query hooks"
```

---

## Task 4.2: Contacts — ContactForm

**Files:**
- Create: `client/src/features/contacts/ContactForm.tsx`

- [ ] **Step 1: Create `client/src/features/contacts/ContactForm.tsx`**

```tsx
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import type { ContactInput } from './api';
import type { Contact } from '@/types';

const schema = z.object({
  firstName: z.string().min(1, 'Required'),
  lastName: z.string().min(1, 'Required'),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().optional(),
  jobTitle: z.string().optional(),
  status: z.enum(['LEAD', 'ACTIVE', 'INACTIVE', 'CUSTOMER']),
  leadSource: z.string().optional(),
  notes: z.string().optional(),
});
type FormData = z.infer<typeof schema>;

export function ContactForm({ initial, onSubmit, submitting }: {
  initial?: Partial<Contact>;
  onSubmit: (data: ContactInput) => void | Promise<void>;
  submitting?: boolean;
}) {
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      firstName: initial?.firstName ?? '', lastName: initial?.lastName ?? '',
      email: initial?.email ?? '', phone: initial?.phone ?? '', jobTitle: initial?.jobTitle ?? '',
      status: (initial?.status as FormData['status']) ?? 'LEAD',
      leadSource: initial?.leadSource ?? '', notes: initial?.notes ?? '',
    },
  });

  const submit = handleSubmit((data) =>
    onSubmit({ ...data, email: data.email || undefined } as ContactInput),
  );

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <Input id="firstName" label="First name" {...register('firstName')} error={errors.firstName?.message} />
        <Input id="lastName" label="Last name" {...register('lastName')} error={errors.lastName?.message} />
      </div>
      <Input id="email" label="Email" {...register('email')} error={errors.email?.message} />
      <div className="grid grid-cols-2 gap-3">
        <Input id="phone" label="Phone" {...register('phone')} />
        <Input id="jobTitle" label="Job title" {...register('jobTitle')} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-slate-700">Status</label>
          <select className="rounded-md border border-slate-300 px-3 py-2 text-sm" {...register('status')}>
            {['LEAD', 'ACTIVE', 'INACTIVE', 'CUSTOMER'].map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <Input id="leadSource" label="Lead source" {...register('leadSource')} />
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-slate-700">Notes</label>
        <textarea className="rounded-md border border-slate-300 px-3 py-2 text-sm" rows={3} {...register('notes')} />
      </div>
      <Button type="submit" loading={submitting}>Save contact</Button>
    </form>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add client/src/features/contacts/ContactForm.tsx
git commit -m "feat(client): contact form (rhf + zod, create/edit)"
```

---

## Task 4.3: Contacts — ContactList (search, filters, pagination, create drawer)

**Files:**
- Modify (replace placeholder): `client/src/features/contacts/ContactList.tsx`

- [ ] **Step 1: Replace `client/src/features/contacts/ContactList.tsx`**

```tsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useContacts, useCreateContact } from './hooks';
import { Table, THead, TR, TH, TD } from '@/components/ui/Table';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Drawer } from '@/components/ui/Drawer';
import { Spinner } from '@/components/ui/Spinner';
import { ContactForm } from './ContactForm';
import { useToastStore } from '@/store/toastStore';
import type { ContactStatus } from '@/types';

const statusTone: Record<ContactStatus, 'gray' | 'blue' | 'green' | 'amber'> = {
  LEAD: 'amber', ACTIVE: 'blue', CUSTOMER: 'green', INACTIVE: 'gray',
};

export function ContactList() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [drawer, setDrawer] = useState(false);
  const debouncedQ = useDebouncedValue(q, 300);
  const push = useToastStore((s) => s.push);

  const { data, isLoading } = useContacts({ q: debouncedQ || undefined, status: status || undefined, page, pageSize: 20 });
  const create = useCreateContact();

  const totalPages = data ? Math.max(1, Math.ceil(data.meta.total / data.meta.pageSize)) : 1;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Contacts</h1>
        <Button onClick={() => setDrawer(true)}>+ New contact</Button>
      </div>

      <div className="flex gap-3">
        <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search name, email, company…"
          className="w-72 rounded-md border border-slate-300 px-3 py-2 text-sm" />
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm">
          <option value="">All statuses</option>
          {['LEAD', 'ACTIVE', 'INACTIVE', 'CUSTOMER'].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {isLoading ? <Spinner /> : (
        <>
          <Table>
            <THead><TR><TH>Name</TH><TH>Email</TH><TH>Company</TH><TH>Status</TH><TH>Owner</TH></TR></THead>
            <tbody>
              {data?.data.map((c) => (
                <TR key={c.id} onClick={() => navigate(`/contacts/${c.id}`)}>
                  <TD>{c.firstName} {c.lastName}</TD>
                  <TD>{c.email ?? '—'}</TD>
                  <TD>{c.company?.name ?? '—'}</TD>
                  <TD><Badge tone={statusTone[c.status]}>{c.status}</Badge></TD>
                  <TD>{c.owner?.fullName ?? '—'}</TD>
                </TR>
              ))}
              {data?.data.length === 0 && <TR><TD>No contacts found.</TD></TR>}
            </tbody>
          </Table>

          <div className="flex items-center justify-between text-sm">
            <span>{data?.meta.total ?? 0} contacts</span>
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Prev</Button>
              <span>Page {page} / {totalPages}</span>
              <Button variant="secondary" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          </div>
        </>
      )}

      <Drawer open={drawer} onClose={() => setDrawer(false)} title="New contact">
        <ContactForm submitting={create.isPending} onSubmit={async (input) => {
          await create.mutateAsync(input);
          push('Contact created', 'success');
          setDrawer(false);
        }} />
      </Drawer>
    </div>
  );
}
```

- [ ] **Step 2: Create `client/src/hooks/useDebouncedValue.ts`**

```ts
import { useEffect, useState } from 'react';
export function useDebouncedValue<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}
```

- [ ] **Step 3: Verify in the browser** — navigate to Contacts, create one, search by name (full-text), paginate. Commit.

```bash
git add client/src/features/contacts/ContactList.tsx client/src/hooks/useDebouncedValue.ts
git commit -m "feat(client): contact list with search, filter, pagination, create drawer"
```

---

## Task 4.4: Reusable CommentThread + ActivityFeed

**Files:**
- Create: `client/src/features/comments/api.ts`, `hooks.ts`, `client/src/components/CommentThread.tsx`
- Create: `client/src/features/activity/api.ts`, `hooks.ts`, `client/src/components/ActivityFeed.tsx`

- [ ] **Step 1: Create `client/src/features/comments/api.ts`**

```ts
import { api } from '@/lib/api';
import type { Comment } from '@/types';

export const commentsApi = {
  list: (entityType: string, entityId: string) =>
    api.get<Comment[]>('/comments', { params: { entityType, entityId } }).then((r) => r.data),
  create: (input: { entityType: string; entityId: string; body: string }) =>
    api.post<Comment>('/comments', input).then((r) => r.data),
  remove: (id: string) => api.delete(`/comments/${id}`).then(() => undefined),
};
```

- [ ] **Step 2: Create `client/src/features/comments/hooks.ts`**

```ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { commentsApi } from './api';

export function useComments(entityType: string, entityId: string) {
  return useQuery({
    queryKey: ['comments', entityType, entityId],
    queryFn: () => commentsApi.list(entityType, entityId),
    enabled: !!entityId,
  });
}
export function useAddComment(entityType: string, entityId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: string) => commentsApi.create({ entityType, entityId, body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['comments', entityType, entityId] }),
  });
}
export function useDeleteComment(entityType: string, entityId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => commentsApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['comments', entityType, entityId] }),
  });
}
```

- [ ] **Step 3: Create `client/src/components/CommentThread.tsx`**

```tsx
import { useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { useComments, useAddComment, useDeleteComment } from '@/features/comments/hooks';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { useAuthStore } from '@/store/authStore';

export function CommentThread({ entityType, entityId }: { entityType: string; entityId: string }) {
  const { user } = useAuthStore();
  const { data, isLoading } = useComments(entityType, entityId);
  const add = useAddComment(entityType, entityId);
  const del = useDeleteComment(entityType, entityId);
  const [body, setBody] = useState('');

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Comments</h3>
      {isLoading ? <Spinner /> : (
        <ul className="space-y-3">
          {data?.map((c) => (
            <li key={c.id} className="flex gap-2">
              <Avatar name={c.user?.fullName ?? '?'} src={c.user?.avatarUrl} size={28} />
              <div className="flex-1">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-medium text-slate-700">{c.user?.fullName}</span>
                  <span>{formatDistanceToNow(new Date(c.createdAt), { addSuffix: true })}</span>
                  {(user?.role === 'ADMIN' || user?.id === c.userId) && (
                    <button onClick={() => del.mutate(c.id)} className="text-red-400 hover:text-red-600">delete</button>
                  )}
                </div>
                <p className="text-sm text-slate-800">{c.body}</p>
              </div>
            </li>
          ))}
          {data?.length === 0 && <li className="text-sm text-slate-400">No comments yet.</li>}
        </ul>
      )}
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (body.trim()) { add.mutate(body); setBody(''); } }}>
        <input value={body} onChange={(e) => setBody(e.target.value)} placeholder="Add a comment…"
          className="flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm" />
        <Button type="submit" size="sm" loading={add.isPending}>Post</Button>
      </form>
    </div>
  );
}
```

- [ ] **Step 4: Create `client/src/features/activity/api.ts` + `hooks.ts`**

`api.ts`:
```ts
import { api } from '@/lib/api';
import type { ActivityLog } from '@/types';
export const activityApi = {
  list: (entityType: string, entityId: string) =>
    api.get<ActivityLog[]>('/activity', { params: { entityType, entityId } }).then((r) => r.data),
};
```
`hooks.ts`:
```ts
import { useQuery } from '@tanstack/react-query';
import { activityApi } from './api';
export function useActivity(entityType: string, entityId: string) {
  return useQuery({
    queryKey: ['activity', entityType, entityId],
    queryFn: () => activityApi.list(entityType, entityId),
    enabled: !!entityId,
  });
}
```

- [ ] **Step 5: Create `client/src/components/ActivityFeed.tsx`**

```tsx
import { format } from 'date-fns';
import { useActivity } from '@/features/activity/hooks';
import { Spinner } from '@/components/ui/Spinner';

const labels: Record<string, string> = {
  created: 'created this', updated: 'updated fields', deleted: 'deleted this',
  stage_changed: 'moved stage', assigned: 'reassigned',
};

export function ActivityFeed({ entityType, entityId }: { entityType: string; entityId: string }) {
  const { data, isLoading } = useActivity(entityType, entityId);
  if (isLoading) return <Spinner />;
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Activity</h3>
      <ol className="space-y-2 border-l border-slate-200 pl-4">
        {data?.map((a) => (
          <li key={a.id} className="relative text-sm">
            <span className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-brand-400" />
            <span className="font-medium text-slate-700">{a.user?.fullName ?? 'Someone'}</span>{' '}
            {labels[a.action] ?? a.action}
            <span className="ml-2 text-xs text-slate-400">{format(new Date(a.createdAt), 'MMM d, HH:mm')}</span>
          </li>
        ))}
        {data?.length === 0 && <li className="text-sm text-slate-400">No activity yet.</li>}
      </ol>
    </div>
  );
}
```

- [ ] **Step 6: Commit**

```bash
git add client/src/features/comments client/src/features/activity client/src/components/CommentThread.tsx client/src/components/ActivityFeed.tsx
git commit -m "feat(client): reusable CommentThread + ActivityFeed components"
```

---

## Task 4.5: Contacts — ContactDetail page

**Files:**
- Create: `client/src/features/contacts/ContactDetail.tsx`
- Modify: `client/src/App.tsx` (add route `contacts/:id`)

- [ ] **Step 1: Create `client/src/features/contacts/ContactDetail.tsx`**

```tsx
import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useContact, useUpdateContact } from './hooks';
import { ContactForm } from './ContactForm';
import { CommentThread } from '@/components/CommentThread';
import { ActivityFeed } from '@/components/ActivityFeed';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { useToastStore } from '@/store/toastStore';

export function ContactDetail() {
  const { id = '' } = useParams();
  const { data, isLoading } = useContact(id);
  const update = useUpdateContact(id);
  const push = useToastStore((s) => s.push);
  const [editing, setEditing] = useState(false);

  if (isLoading || !data) return <Spinner />;

  return (
    <div className="grid grid-cols-3 gap-6">
      <div className="col-span-2 space-y-6">
        <div className="rounded-lg border bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <h1 className="text-xl font-semibold">{data.firstName} {data.lastName}</h1>
            <Button variant="secondary" size="sm" onClick={() => setEditing((e) => !e)}>{editing ? 'Cancel' : 'Edit'}</Button>
          </div>
          {editing ? (
            <ContactForm initial={data} submitting={update.isPending} onSubmit={async (input) => {
              await update.mutateAsync(input); push('Contact updated', 'success'); setEditing(false);
            }} />
          ) : (
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div><dt className="text-slate-400">Email</dt><dd>{data.email ?? '—'}</dd></div>
              <div><dt className="text-slate-400">Phone</dt><dd>{data.phone ?? '—'}</dd></div>
              <div><dt className="text-slate-400">Company</dt><dd>{data.company?.name ?? '—'}</dd></div>
              <div><dt className="text-slate-400">Status</dt><dd><Badge tone="blue">{data.status}</Badge></dd></div>
              <div className="col-span-2"><dt className="text-slate-400">Notes</dt><dd>{data.notes ?? '—'}</dd></div>
            </dl>
          )}
        </div>

        <div className="rounded-lg border bg-white p-5">
          <h2 className="mb-3 font-semibold">Related deals</h2>
          <ul className="space-y-1 text-sm">
            {data.deals.map((d) => <li key={d.id}>{d.title} — {d.pipelineStage?.name}</li>)}
            {data.deals.length === 0 && <li className="text-slate-400">None</li>}
          </ul>
        </div>

        <div className="rounded-lg border bg-white p-5">
          <h2 className="mb-3 font-semibold">Related tasks</h2>
          <ul className="space-y-1 text-sm">
            {data.tasks.map((t) => <li key={t.id}>{t.title} — {t.status}</li>)}
            {data.tasks.length === 0 && <li className="text-slate-400">None</li>}
          </ul>
        </div>

        <div className="rounded-lg border bg-white p-5">
          <CommentThread entityType="contact" entityId={id} />
        </div>
      </div>

      <div className="rounded-lg border bg-white p-5">
        <ActivityFeed entityType="contact" entityId={id} />
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Add route in `App.tsx`** — import `ContactDetail` and add inside the layout route:
```tsx
<Route path="contacts/:id" element={<ContactDetail />} />
```

- [ ] **Step 3: Verify in browser** (open a contact, edit inline, add a comment). Commit.

```bash
git add client/src/features/contacts/ContactDetail.tsx client/src/App.tsx
git commit -m "feat(client): contact detail with inline edit, related data, comments, activity"
```

---

## Task 4.6: Companies — api, hooks, list, detail

**Files:**
- Create: `client/src/features/companies/api.ts`, `hooks.ts`, `CompanyForm.tsx`, `CompanyDetail.tsx`
- Modify (replace placeholder): `client/src/features/companies/CompanyList.tsx`
- Modify: `client/src/App.tsx`

- [ ] **Step 1: Create `client/src/features/companies/api.ts`**

```ts
import { api } from '@/lib/api';
import type { Company, Contact, Deal, Paginated } from '@/types';

export interface CompanyFilters { q?: string; page?: number; pageSize?: number; }
export interface CompanyInput {
  name: string; website?: string; industry?: string; size?: string;
  address?: Record<string, unknown>; customFields?: Record<string, unknown>; ownerId?: string;
}
export type CompanyDetail = Company & { contacts: Contact[]; deals: Deal[]; owner?: { id: string; fullName: string } };

export const companiesApi = {
  list: (filters: CompanyFilters) => api.get<Paginated<Company>>('/companies', { params: filters }).then((r) => r.data),
  get: (id: string) => api.get<CompanyDetail>(`/companies/${id}`).then((r) => r.data),
  create: (input: CompanyInput) => api.post<Company>('/companies', input).then((r) => r.data),
  update: (id: string, input: Partial<CompanyInput>) => api.patch<Company>(`/companies/${id}`, input).then((r) => r.data),
  remove: (id: string) => api.delete(`/companies/${id}`).then(() => undefined),
};
```

- [ ] **Step 2: Create `client/src/features/companies/hooks.ts`**

```ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { companiesApi, CompanyFilters, CompanyInput } from './api';

export function useCompanies(filters: CompanyFilters) {
  return useQuery({ queryKey: ['companies', filters], queryFn: () => companiesApi.list(filters) });
}
export function useCompany(id: string) {
  return useQuery({ queryKey: ['company', id], queryFn: () => companiesApi.get(id), enabled: !!id });
}
export function useCreateCompany() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (i: CompanyInput) => companiesApi.create(i), onSuccess: () => qc.invalidateQueries({ queryKey: ['companies'] }) });
}
export function useUpdateCompany(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (i: Partial<CompanyInput>) => companiesApi.update(id, i),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['company', id] }); qc.invalidateQueries({ queryKey: ['companies'] }); },
  });
}
```

- [ ] **Step 3: Create `client/src/features/companies/CompanyForm.tsx`**

```tsx
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import type { CompanyInput } from './api';
import type { Company } from '@/types';

const schema = z.object({
  name: z.string().min(1, 'Required'),
  website: z.string().url().optional().or(z.literal('')),
  industry: z.string().optional(),
  size: z.string().optional(),
});
type FormData = z.infer<typeof schema>;

export function CompanyForm({ initial, onSubmit, submitting }: {
  initial?: Partial<Company>; onSubmit: (d: CompanyInput) => void | Promise<void>; submitting?: boolean;
}) {
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { name: initial?.name ?? '', website: initial?.website ?? '', industry: initial?.industry ?? '', size: initial?.size ?? '' },
  });
  return (
    <form onSubmit={handleSubmit((d) => onSubmit({ ...d, website: d.website || undefined } as CompanyInput))} className="space-y-3">
      <Input id="name" label="Company name" {...register('name')} error={errors.name?.message} />
      <Input id="website" label="Website" {...register('website')} error={errors.website?.message} />
      <div className="grid grid-cols-2 gap-3">
        <Input id="industry" label="Industry" {...register('industry')} />
        <Input id="size" label="Size" {...register('size')} />
      </div>
      <Button type="submit" loading={submitting}>Save company</Button>
    </form>
  );
}
```

- [ ] **Step 4: Replace `client/src/features/companies/CompanyList.tsx`**

```tsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCompanies, useCreateCompany } from './hooks';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { Table, THead, TR, TH, TD } from '@/components/ui/Table';
import { Button } from '@/components/ui/Button';
import { Drawer } from '@/components/ui/Drawer';
import { Spinner } from '@/components/ui/Spinner';
import { CompanyForm } from './CompanyForm';
import { useToastStore } from '@/store/toastStore';

export function CompanyList() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [drawer, setDrawer] = useState(false);
  const debouncedQ = useDebouncedValue(q, 300);
  const push = useToastStore((s) => s.push);
  const { data, isLoading } = useCompanies({ q: debouncedQ || undefined, page, pageSize: 20 });
  const create = useCreateCompany();
  const totalPages = data ? Math.max(1, Math.ceil(data.meta.total / data.meta.pageSize)) : 1;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Companies</h1>
        <Button onClick={() => setDrawer(true)}>+ New company</Button>
      </div>
      <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search companies…"
        className="w-72 rounded-md border border-slate-300 px-3 py-2 text-sm" />
      {isLoading ? <Spinner /> : (
        <>
          <Table>
            <THead><TR><TH>Name</TH><TH>Industry</TH><TH>Contacts</TH><TH>Deals</TH><TH>Owner</TH></TR></THead>
            <tbody>
              {data?.data.map((c) => (
                <TR key={c.id} onClick={() => navigate(`/companies/${c.id}`)}>
                  <TD>{c.name}</TD><TD>{c.industry ?? '—'}</TD>
                  <TD>{c._count?.contacts ?? 0}</TD><TD>{c._count?.deals ?? 0}</TD>
                  <TD>{(c as any).owner?.fullName ?? '—'}</TD>
                </TR>
              ))}
              {data?.data.length === 0 && <TR><TD>No companies.</TD></TR>}
            </tbody>
          </Table>
          <div className="flex items-center justify-between text-sm">
            <span>{data?.meta.total ?? 0} companies</span>
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Prev</Button>
              <span>Page {page} / {totalPages}</span>
              <Button variant="secondary" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          </div>
        </>
      )}
      <Drawer open={drawer} onClose={() => setDrawer(false)} title="New company">
        <CompanyForm submitting={create.isPending} onSubmit={async (input) => {
          await create.mutateAsync(input); push('Company created', 'success'); setDrawer(false);
        }} />
      </Drawer>
    </div>
  );
}
```

- [ ] **Step 5: Create `client/src/features/companies/CompanyDetail.tsx`**

```tsx
import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useCompany, useUpdateCompany } from './hooks';
import { CompanyForm } from './CompanyForm';
import { ActivityFeed } from '@/components/ActivityFeed';
import { CommentThread } from '@/components/CommentThread';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { Table, THead, TR, TH, TD } from '@/components/ui/Table';
import { useToastStore } from '@/store/toastStore';

export function CompanyDetail() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { data, isLoading } = useCompany(id);
  const update = useUpdateCompany(id);
  const push = useToastStore((s) => s.push);
  const [editing, setEditing] = useState(false);
  if (isLoading || !data) return <Spinner />;
  return (
    <div className="grid grid-cols-3 gap-6">
      <div className="col-span-2 space-y-6">
        <div className="rounded-lg border bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <h1 className="text-xl font-semibold">{data.name}</h1>
            <Button variant="secondary" size="sm" onClick={() => setEditing((e) => !e)}>{editing ? 'Cancel' : 'Edit'}</Button>
          </div>
          {editing ? (
            <CompanyForm initial={data} submitting={update.isPending} onSubmit={async (input) => {
              await update.mutateAsync(input); push('Company updated', 'success'); setEditing(false);
            }} />
          ) : (
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div><dt className="text-slate-400">Website</dt><dd>{data.website ?? '—'}</dd></div>
              <div><dt className="text-slate-400">Industry</dt><dd>{data.industry ?? '—'}</dd></div>
              <div><dt className="text-slate-400">Size</dt><dd>{data.size ?? '—'}</dd></div>
            </dl>
          )}
        </div>
        <div className="rounded-lg border bg-white p-5">
          <h2 className="mb-3 font-semibold">Contacts</h2>
          <Table>
            <THead><TR><TH>Name</TH><TH>Email</TH><TH>Status</TH></TR></THead>
            <tbody>
              {data.contacts.map((c) => (
                <TR key={c.id} onClick={() => navigate(`/contacts/${c.id}`)}>
                  <TD>{c.firstName} {c.lastName}</TD><TD>{c.email ?? '—'}</TD><TD>{c.status}</TD>
                </TR>
              ))}
              {data.contacts.length === 0 && <TR><TD>No contacts.</TD></TR>}
            </tbody>
          </Table>
        </div>
        <div className="rounded-lg border bg-white p-5"><CommentThread entityType="company" entityId={id} /></div>
      </div>
      <div className="rounded-lg border bg-white p-5"><ActivityFeed entityType="company" entityId={id} /></div>
    </div>
  );
}
```

- [ ] **Step 6: Add routes in `App.tsx`** — import `CompanyDetail`, add `<Route path="companies/:id" element={<CompanyDetail />} />`. Commit.

```bash
git add client/src/features/companies client/src/App.tsx
git commit -m "feat(client): companies list, form, and detail with associated contacts"
```

---

## Task 4.7: Deals — api + hooks + stages hook

**Files:**
- Create: `client/src/features/deals/api.ts`, `hooks.ts`, `client/src/features/stages/api.ts`, `hooks.ts`

- [ ] **Step 1: Create `client/src/features/stages/api.ts` + `hooks.ts`**

`api.ts`:
```ts
import { api } from '@/lib/api';
import type { PipelineStage } from '@/types';
export const stagesApi = {
  list: () => api.get<PipelineStage[]>('/pipeline-stages').then((r) => r.data),
};
```
`hooks.ts`:
```ts
import { useQuery } from '@tanstack/react-query';
import { stagesApi } from './api';
export function useStages() {
  return useQuery({ queryKey: ['stages'], queryFn: () => stagesApi.list(), staleTime: 5 * 60_000 });
}
```

- [ ] **Step 2: Create `client/src/features/deals/api.ts`**

```ts
import { api } from '@/lib/api';
import type { Deal, Paginated, ActivityLog, Task } from '@/types';

export interface DealFilters { pipelineStageId?: string; ownerId?: string; companyId?: string; contactId?: string; page?: number; pageSize?: number; }
export interface DealInput {
  title: string; value?: number; currency?: string; pipelineStageId: string;
  contactId?: string; companyId?: string; expectedCloseDate?: string; probability?: number;
  ownerId?: string; customFields?: Record<string, unknown>;
}
export type DealDetailData = Deal & { tasks: Task[]; activities: ActivityLog[] };

export const dealsApi = {
  list: (filters: DealFilters) => api.get<Paginated<Deal>>('/deals', { params: filters }).then((r) => r.data),
  get: (id: string) => api.get<DealDetailData>(`/deals/${id}`).then((r) => r.data),
  create: (input: DealInput) => api.post<Deal>('/deals', input).then((r) => r.data),
  update: (id: string, input: Partial<DealInput>) => api.patch<Deal>(`/deals/${id}`, input).then((r) => r.data),
  moveStage: (id: string, pipelineStageId: string) => api.patch<Deal>(`/deals/${id}/stage`, { pipelineStageId }).then((r) => r.data),
  remove: (id: string) => api.delete(`/deals/${id}`).then(() => undefined),
};
```

- [ ] **Step 3: Create `client/src/features/deals/hooks.ts`**

```ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { dealsApi, DealFilters, DealInput } from './api';
import type { Paginated, Deal } from '@/types';

export function useDeals(filters: DealFilters = {}) {
  return useQuery({ queryKey: ['deals', filters], queryFn: () => dealsApi.list(filters) });
}
export function useDeal(id: string) {
  return useQuery({ queryKey: ['deal', id], queryFn: () => dealsApi.get(id), enabled: !!id });
}
export function useCreateDeal() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (i: DealInput) => dealsApi.create(i), onSuccess: () => qc.invalidateQueries({ queryKey: ['deals'] }) });
}
export function useUpdateDeal(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (i: Partial<DealInput>) => dealsApi.update(id, i),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['deal', id] }); qc.invalidateQueries({ queryKey: ['deals'] }); },
  });
}

// Optimistic stage move keyed by the board filter (we use {} for the full board).
export function useMoveStage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, stageId }: { id: string; stageId: string }) => dealsApi.moveStage(id, stageId),
    onMutate: async ({ id, stageId }) => {
      await qc.cancelQueries({ queryKey: ['deals'] });
      const prev = qc.getQueryData<Paginated<Deal>>(['deals', {}]);
      if (prev) {
        qc.setQueryData<Paginated<Deal>>(['deals', {}], {
          ...prev,
          data: prev.data.map((d) => (d.id === id ? { ...d, pipelineStageId: stageId } : d)),
        });
      }
      return { prev };
    },
    onError: (_e, _v, ctx) => { if (ctx?.prev) qc.setQueryData(['deals', {}], ctx.prev); },
    onSettled: () => qc.invalidateQueries({ queryKey: ['deals'] }),
  });
}
```

- [ ] **Step 4: Commit**

```bash
git add client/src/features/deals/api.ts client/src/features/deals/hooks.ts client/src/features/stages
git commit -m "feat(client): deals + stages api and react-query hooks (with optimistic stage move)"
```

---

## Task 4.8: Deals — DealCard, DealForm, PipelineView (kanban)

**Files:**
- Create: `client/src/features/deals/DealCard.tsx`, `DealForm.tsx`
- Modify (replace placeholder): `client/src/features/deals/PipelineView.tsx`

- [ ] **Step 1: Create `client/src/features/deals/DealCard.tsx`**

```tsx
import { Draggable } from '@hello-pangea/dnd';
import type { Deal } from '@/types';

export function DealCard({ deal, index, onClick }: { deal: Deal; index: number; onClick: () => void }) {
  return (
    <Draggable draggableId={deal.id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          onClick={onClick}
          className={`mb-2 cursor-pointer rounded-md border bg-white p-3 shadow-sm transition ${snapshot.isDragging ? 'shadow-lg ring-2 ring-brand-300' : ''}`}
        >
          <div className="text-sm font-medium text-slate-800">{deal.title}</div>
          <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
            <span>{deal.currency} {Number(deal.value).toLocaleString()}</span>
            <span>{deal.probability}%</span>
          </div>
          {deal.company?.name && <div className="mt-1 text-xs text-slate-400">{deal.company.name}</div>}
        </div>
      )}
    </Draggable>
  );
}
```

- [ ] **Step 2: Create `client/src/features/deals/DealForm.tsx`**

```tsx
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useStages } from '@/features/stages/hooks';
import type { DealInput } from './api';

const schema = z.object({
  title: z.string().min(1, 'Required'),
  value: z.coerce.number().min(0),
  currency: z.string().length(3),
  pipelineStageId: z.string().uuid(),
  probability: z.coerce.number().int().min(0).max(100),
  expectedCloseDate: z.string().optional(),
});
type FormData = z.infer<typeof schema>;

export function DealForm({ defaultStageId, onSubmit, submitting }: {
  defaultStageId?: string; onSubmit: (d: DealInput) => void | Promise<void>; submitting?: boolean;
}) {
  const { data: stages } = useStages();
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { currency: 'USD', value: 0, probability: 0, pipelineStageId: defaultStageId },
  });
  return (
    <form onSubmit={handleSubmit((d) => onSubmit(d as DealInput))} className="space-y-3">
      <Input id="title" label="Title" {...register('title')} error={errors.title?.message} />
      <div className="grid grid-cols-2 gap-3">
        <Input id="value" label="Value" type="number" step="0.01" {...register('value')} error={errors.value?.message} />
        <Input id="currency" label="Currency" {...register('currency')} error={errors.currency?.message} />
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-slate-700">Stage</label>
        <select className="rounded-md border border-slate-300 px-3 py-2 text-sm" {...register('pipelineStageId')}>
          {stages?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Input id="probability" label="Probability %" type="number" {...register('probability')} error={errors.probability?.message} />
        <Input id="expectedCloseDate" label="Expected close" type="date" {...register('expectedCloseDate')} />
      </div>
      <Button type="submit" loading={submitting}>Save deal</Button>
    </form>
  );
}
```

- [ ] **Step 3: Replace `client/src/features/deals/PipelineView.tsx`**

```tsx
import { useState } from 'react';
import { DragDropContext, Droppable, DropResult } from '@hello-pangea/dnd';
import { useStages } from '@/features/stages/hooks';
import { useDeals, useMoveStage, useCreateDeal } from './hooks';
import { DealCard } from './DealCard';
import { DealForm } from './DealForm';
import { DealDetail } from './DealDetail';
import { Button } from '@/components/ui/Button';
import { Drawer } from '@/components/ui/Drawer';
import { Spinner } from '@/components/ui/Spinner';
import { useToastStore } from '@/store/toastStore';

export function PipelineView() {
  const { data: stages, isLoading: stagesLoading } = useStages();
  const { data: deals, isLoading: dealsLoading } = useDeals({}); // full board
  const move = useMoveStage();
  const create = useCreateDeal();
  const push = useToastStore((s) => s.push);
  const [createFor, setCreateFor] = useState<string | null>(null);
  const [openDeal, setOpenDeal] = useState<string | null>(null);

  if (stagesLoading || dealsLoading) return <Spinner />;

  const onDragEnd = (result: DropResult) => {
    const { destination, draggableId } = result;
    if (!destination) return;
    move.mutate({ id: draggableId, stageId: destination.droppableId });
  };

  const dealsByStage = (stageId: string) => deals?.data.filter((d) => d.pipelineStageId === stageId) ?? [];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Pipeline</h1>
      <DragDropContext onDragEnd={onDragEnd}>
        <div className="flex gap-4 overflow-x-auto pb-4">
          {stages?.map((stage) => (
            <Droppable droppableId={stage.id} key={stage.id}>
              {(provided) => (
                <div ref={provided.innerRef} {...provided.droppableProps}
                  className="w-72 flex-shrink-0 rounded-lg bg-slate-100 p-3">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="flex items-center gap-2 text-sm font-semibold">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: stage.color ?? '#94a3b8' }} />
                      {stage.name}
                    </span>
                    <button onClick={() => setCreateFor(stage.id)} className="text-slate-400 hover:text-brand-600">+</button>
                  </div>
                  {dealsByStage(stage.id).map((deal, i) => (
                    <DealCard key={deal.id} deal={deal} index={i} onClick={() => setOpenDeal(deal.id)} />
                  ))}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          ))}
        </div>
      </DragDropContext>

      <Drawer open={!!createFor} onClose={() => setCreateFor(null)} title="New deal" width="max-w-md">
        <DealForm defaultStageId={createFor ?? undefined} submitting={create.isPending} onSubmit={async (input) => {
          await create.mutateAsync(input); push('Deal created', 'success'); setCreateFor(null);
        }} />
      </Drawer>

      {openDeal && <DealDetail id={openDeal} onClose={() => setOpenDeal(null)} />}
    </div>
  );
}
```

- [ ] **Step 4: Commit (DealDetail created next)**

```bash
git add client/src/features/deals/DealCard.tsx client/src/features/deals/DealForm.tsx client/src/features/deals/PipelineView.tsx
git commit -m "feat(client): kanban pipeline with drag-drop stage moves + create"
```

---

## Task 4.9: Deals — DealDetail slide-out

**Files:**
- Create: `client/src/features/deals/DealDetail.tsx`

- [ ] **Step 1: Create `client/src/features/deals/DealDetail.tsx`**

```tsx
import { useState } from 'react';
import { useDeal, useUpdateDeal } from './hooks';
import { Drawer } from '@/components/ui/Drawer';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Spinner } from '@/components/ui/Spinner';
import { CommentThread } from '@/components/CommentThread';
import { ActivityFeed } from '@/components/ActivityFeed';
import { useToastStore } from '@/store/toastStore';

export function DealDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const { data, isLoading } = useDeal(id);
  const update = useUpdateDeal(id);
  const push = useToastStore((s) => s.push);
  const [title, setTitle] = useState<string | null>(null);
  const [value, setValue] = useState<string | null>(null);

  const save = async () => {
    await update.mutateAsync({
      ...(title !== null ? { title } : {}),
      ...(value !== null ? { value: Number(value) } : {}),
    });
    push('Deal updated', 'success');
    setTitle(null); setValue(null);
  };

  return (
    <Drawer open onClose={onClose} title="Deal">
      {isLoading || !data ? <Spinner /> : (
        <div className="space-y-6">
          <div className="space-y-3">
            <Input label="Title" value={title ?? data.title} onChange={(e) => setTitle(e.target.value)} />
            <Input label="Value" type="number" value={value ?? String(data.value)} onChange={(e) => setValue(e.target.value)} />
            <div className="text-sm text-slate-500">Stage: {data.pipelineStage?.name} · {data.probability}%</div>
            {(title !== null || value !== null) && <Button size="sm" loading={update.isPending} onClick={save}>Save changes</Button>}
          </div>

          <div>
            <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">Tasks</h3>
            <ul className="space-y-1 text-sm">
              {data.tasks.map((t) => <li key={t.id}>{t.title} — {t.status}</li>)}
              {data.tasks.length === 0 && <li className="text-slate-400">None</li>}
            </ul>
          </div>

          <CommentThread entityType="deal" entityId={id} />
          <ActivityFeed entityType="deal" entityId={id} />
        </div>
      )}
    </Drawer>
  );
}
```

- [ ] **Step 2: Verify the kanban end-to-end** — drag a card between columns (it sticks via optimistic update + server PATCH), open a card to see the detail drawer, edit title/value. Commit.

```bash
git add client/src/features/deals/DealDetail.tsx
git commit -m "feat(client): deal detail slide-out with inline edit, tasks, comments, activity"
```

---

## Task 4.10: Tasks — api, hooks, TaskList, TaskDetail

**Files:**
- Create: `client/src/features/tasks/api.ts`, `hooks.ts`, `TaskForm.tsx`, `TaskDetail.tsx`
- Modify (replace placeholder): `client/src/features/tasks/TaskList.tsx`

- [ ] **Step 1: Create `client/src/features/tasks/api.ts`**

```ts
import { api } from '@/lib/api';
import type { Task, Paginated } from '@/types';

export interface TaskFilters {
  mine?: boolean; status?: string; priority?: string; assignedToId?: string;
  relatedDealId?: string; relatedContactId?: string; page?: number; pageSize?: number;
}
export interface TaskInput {
  title: string; description?: string; dueDate?: string; priority?: string; status?: string;
  assignedToId: string; relatedContactId?: string; relatedDealId?: string;
}

export const tasksApi = {
  list: (filters: TaskFilters) => api.get<Paginated<Task>>('/tasks', { params: filters }).then((r) => r.data),
  create: (input: TaskInput) => api.post<Task>('/tasks', input).then((r) => r.data),
  update: (id: string, input: Partial<TaskInput>) => api.patch<Task>(`/tasks/${id}`, input).then((r) => r.data),
  remove: (id: string) => api.delete(`/tasks/${id}`).then(() => undefined),
};
```

- [ ] **Step 2: Create `client/src/features/tasks/hooks.ts`**

```ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { tasksApi, TaskFilters, TaskInput } from './api';

export function useTasks(filters: TaskFilters) {
  return useQuery({ queryKey: ['tasks', filters], queryFn: () => tasksApi.list(filters) });
}
export function useCreateTask() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (i: TaskInput) => tasksApi.create(i), onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks'] }) });
}
export function useUpdateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<TaskInput> }) => tasksApi.update(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks'] }),
  });
}
export function useDeleteTask() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id: string) => tasksApi.remove(id), onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks'] }) });
}
```

- [ ] **Step 3: Create `client/src/features/tasks/TaskForm.tsx`** (needs a users list for assignee — uses the admin users hook from Plan 05; for now allow assigning to self)

```tsx
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useAuthStore } from '@/store/authStore';
import type { TaskInput } from './api';

const schema = z.object({
  title: z.string().min(1, 'Required'),
  description: z.string().optional(),
  dueDate: z.string().optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']),
  assignedToId: z.string().uuid(),
});
type FormData = z.infer<typeof schema>;

export function TaskForm({ onSubmit, submitting, relatedDealId, relatedContactId }: {
  onSubmit: (d: TaskInput) => void | Promise<void>; submitting?: boolean;
  relatedDealId?: string; relatedContactId?: string;
}) {
  const user = useAuthStore((s) => s.user);
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { priority: 'MEDIUM', assignedToId: user?.id },
  });
  return (
    <form onSubmit={handleSubmit((d) => onSubmit({ ...d, relatedDealId, relatedContactId } as TaskInput))} className="space-y-3">
      <Input id="title" label="Title" {...register('title')} error={errors.title?.message} />
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-slate-700">Description</label>
        <textarea className="rounded-md border border-slate-300 px-3 py-2 text-sm" rows={2} {...register('description')} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Input id="dueDate" label="Due date" type="date" {...register('dueDate')} />
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-slate-700">Priority</label>
          <select className="rounded-md border border-slate-300 px-3 py-2 text-sm" {...register('priority')}>
            {['LOW', 'MEDIUM', 'HIGH'].map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
      </div>
      <Button type="submit" loading={submitting}>Save task</Button>
    </form>
  );
}
```

> Assignee defaults to the current user. The admin Users hook (Plan 05) can be swapped in to render a full assignee `<select>`; this keeps Phase 4 self-contained.

- [ ] **Step 4: Replace `client/src/features/tasks/TaskList.tsx`**

```tsx
import { useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { useTasks, useCreateTask, useUpdateTask } from './hooks';
import { Table, THead, TR, TH, TD } from '@/components/ui/Table';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Drawer } from '@/components/ui/Drawer';
import { Spinner } from '@/components/ui/Spinner';
import { TaskForm } from './TaskForm';
import { useToastStore } from '@/store/toastStore';
import type { TaskPriority, TaskStatus } from '@/types';

const priorityTone: Record<TaskPriority, 'gray' | 'amber' | 'red'> = { LOW: 'gray', MEDIUM: 'amber', HIGH: 'red' };
const STATUSES: TaskStatus[] = ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];

export function TaskList() {
  const [mine, setMine] = useState(true);
  const [status, setStatus] = useState('');
  const [drawer, setDrawer] = useState(false);
  const push = useToastStore((s) => s.push);
  const { data, isLoading } = useTasks({ mine, status: status || undefined, page: 1, pageSize: 50 });
  const create = useCreateTask();
  const update = useUpdateTask();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Tasks</h1>
        <Button onClick={() => setDrawer(true)}>+ New task</Button>
      </div>
      <div className="flex gap-3 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} /> My tasks</label>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-md border border-slate-300 px-3 py-1.5">
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {isLoading ? <Spinner /> : (
        <Table>
          <THead><TR><TH>Title</TH><TH>Priority</TH><TH>Due</TH><TH>Assignee</TH><TH>Status</TH></TR></THead>
          <tbody>
            {data?.data.map((t) => (
              <TR key={t.id}>
                <TD>{t.title}</TD>
                <TD><Badge tone={priorityTone[t.priority]}>{t.priority}</Badge></TD>
                <TD>{t.dueDate ? formatDistanceToNow(new Date(t.dueDate), { addSuffix: true }) : '—'}</TD>
                <TD>{t.assignedTo?.fullName ?? '—'}</TD>
                <TD>
                  <select value={t.status} onChange={(e) => update.mutate({ id: t.id, input: { status: e.target.value } })}
                    className="rounded border border-slate-300 px-2 py-1 text-xs">
                    {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </TD>
              </TR>
            ))}
            {data?.data.length === 0 && <TR><TD>No tasks.</TD></TR>}
          </tbody>
        </Table>
      )}
      <Drawer open={drawer} onClose={() => setDrawer(false)} title="New task" width="max-w-md">
        <TaskForm submitting={create.isPending} onSubmit={async (input) => {
          await create.mutateAsync(input); push('Task created', 'success'); setDrawer(false);
        }} />
      </Drawer>
    </div>
  );
}
```

- [ ] **Step 5: Verify** — create a task, change status inline (COMPLETED sets completedAt server-side). Commit.

```bash
git add client/src/features/tasks
git commit -m "feat(client): task list with quick status change + create drawer"
```

---

## Task 4.11: Tasks — TaskCalendar (month view)

**Files:**
- Create: `client/src/features/tasks/TaskCalendar.tsx`
- Modify: `client/src/features/tasks/TaskList.tsx` (add a view toggle) and `App.tsx` (optional `/tasks/calendar`)

- [ ] **Step 1: Create `client/src/features/tasks/TaskCalendar.tsx`**

```tsx
import { useMemo, useState } from 'react';
import { startOfMonth, endOfMonth, startOfWeek, endOfWeek, eachDayOfInterval, format, isSameMonth, isSameDay, addMonths } from 'date-fns';
import { useTasks } from './hooks';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import type { TaskPriority } from '@/types';

const priorityColor: Record<TaskPriority, string> = { LOW: 'bg-slate-300', MEDIUM: 'bg-amber-400', HIGH: 'bg-red-500' };

export function TaskCalendar() {
  const [cursor, setCursor] = useState(() => startOfMonth(new Date()));
  const { data, isLoading } = useTasks({ mine: true, page: 1, pageSize: 200 });

  const days = useMemo(() => {
    const gridStart = startOfWeek(startOfMonth(cursor));
    const gridEnd = endOfWeek(endOfMonth(cursor));
    return eachDayOfInterval({ start: gridStart, end: gridEnd });
  }, [cursor]);

  const tasksFor = (day: Date) => data?.data.filter((t) => t.dueDate && isSameDay(new Date(t.dueDate), day)) ?? [];

  if (isLoading) return <Spinner />;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">{format(cursor, 'MMMM yyyy')}</h2>
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" onClick={() => setCursor((c) => addMonths(c, -1))}>‹</Button>
          <Button size="sm" variant="secondary" onClick={() => setCursor(startOfMonth(new Date()))}>Today</Button>
          <Button size="sm" variant="secondary" onClick={() => setCursor((c) => addMonths(c, 1))}>›</Button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border bg-slate-200 text-sm">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
          <div key={d} className="bg-slate-50 px-2 py-1 text-xs font-medium text-slate-500">{d}</div>
        ))}
        {days.map((day) => (
          <div key={day.toISOString()} className={`min-h-[88px] bg-white p-1 ${isSameMonth(day, cursor) ? '' : 'bg-slate-50 text-slate-400'}`}>
            <div className="text-xs">{format(day, 'd')}</div>
            <div className="mt-1 space-y-1">
              {tasksFor(day).map((t) => (
                <div key={t.id} className="flex items-center gap-1 truncate text-xs">
                  <span className={`h-2 w-2 rounded-full ${priorityColor[t.priority]}`} />
                  <span className="truncate">{t.title}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Add a list/calendar toggle in `TaskList.tsx`** — add a `view` state and conditionally render `<TaskCalendar />`:
```tsx
// near top of TaskList component body:
const [view, setView] = useState<'list' | 'calendar'>('list');
// in the filter row, add:
<Button size="sm" variant={view === 'list' ? 'primary' : 'secondary'} onClick={() => setView('list')}>List</Button>
<Button size="sm" variant={view === 'calendar' ? 'primary' : 'secondary'} onClick={() => setView('calendar')}>Calendar</Button>
// then wrap the table block: {view === 'calendar' ? <TaskCalendar /> : (<Table>…</Table>)}
```
Add `import { TaskCalendar } from './TaskCalendar';` at top.

- [ ] **Step 3: Verify the calendar renders with priority-colored dots. Commit.**

```bash
git add client/src/features/tasks/TaskCalendar.tsx client/src/features/tasks/TaskList.tsx
git commit -m "feat(client): task calendar month view with priority colors"
```

---

## Task 4.12: Reports dashboard (cards + Recharts)

**Files:**
- Create: `client/src/features/reports/api.ts`, `hooks.ts`, `charts/StageBarChart.tsx`, `charts/ActivityLineChart.tsx`, `charts/FunnelChart.tsx`
- Modify (replace placeholder): `client/src/features/reports/DashboardPage.tsx`

- [ ] **Step 1: Create `client/src/features/reports/api.ts`**

```ts
import { api } from '@/lib/api';

export interface SalesSummary {
  totalPipelineValue: number; weightedForecast: number; avgDealSize: number;
  dealsWon: number; dealsLost: number;
  byStage: { stageId: string; stageName: string; color?: string | null; count: number; value: number }[];
}
export interface ActivityReport {
  tasksCompleted: number; newLeads: number; timeline: { day: string; count: number }[];
}

export const reportsApi = {
  salesSummary: () => api.get<SalesSummary>('/reports/sales-summary').then((r) => r.data),
  activity: (days = 30) => api.get<ActivityReport>('/reports/activity', { params: { days } }).then((r) => r.data),
};
```

- [ ] **Step 2: Create `client/src/features/reports/hooks.ts`**

```ts
import { useQuery } from '@tanstack/react-query';
import { reportsApi } from './api';

export function useSalesSummary() {
  return useQuery({ queryKey: ['report', 'sales-summary'], queryFn: () => reportsApi.salesSummary() });
}
export function useActivityReport(days = 30) {
  return useQuery({ queryKey: ['report', 'activity', days], queryFn: () => reportsApi.activity(days) });
}
```

- [ ] **Step 3: Create `client/src/features/reports/charts/StageBarChart.tsx`**

```tsx
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import type { SalesSummary } from '../api';

export function StageBarChart({ byStage }: { byStage: SalesSummary['byStage'] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={byStage}>
        <XAxis dataKey="stageName" tick={{ fontSize: 12 }} />
        <YAxis tick={{ fontSize: 12 }} />
        <Tooltip formatter={(v: number) => v.toLocaleString()} />
        <Bar dataKey="value" radius={[4, 4, 0, 0]}>
          {byStage.map((s) => <Cell key={s.stageId} fill={s.color ?? '#6366f1'} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
```

- [ ] **Step 4: Create `client/src/features/reports/charts/ActivityLineChart.tsx`**

```tsx
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import type { ActivityReport } from '../api';

export function ActivityLineChart({ timeline }: { timeline: ActivityReport['timeline'] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={timeline}>
        <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
        <XAxis dataKey="day" tick={{ fontSize: 11 }} />
        <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
        <Tooltip />
        <Line type="monotone" dataKey="count" stroke="#4f46e5" strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}
```

- [ ] **Step 5: Create `client/src/features/reports/charts/FunnelChart.tsx`** (a deterministic horizontal-bar funnel using stage counts; Recharts has no built-in funnel, so render proportional bars)

```tsx
import type { SalesSummary } from '../api';

export function FunnelChart({ byStage }: { byStage: SalesSummary['byStage'] }) {
  const max = Math.max(1, ...byStage.map((s) => s.count));
  return (
    <div className="space-y-2">
      {byStage.map((s) => (
        <div key={s.stageId} className="flex items-center gap-3 text-sm">
          <span className="w-28 truncate text-slate-600">{s.stageName}</span>
          <div className="flex-1">
            <div className="h-5 rounded" style={{ width: `${(s.count / max) * 100}%`, background: s.color ?? '#6366f1', minWidth: s.count ? 8 : 0 }} />
          </div>
          <span className="w-8 text-right text-slate-500">{s.count}</span>
        </div>
      ))}
    </div>
  );
}
```

- [ ] **Step 6: Replace `client/src/features/reports/DashboardPage.tsx`**

```tsx
import { useSalesSummary, useActivityReport } from './hooks';
import { StageBarChart } from './charts/StageBarChart';
import { ActivityLineChart } from './charts/ActivityLineChart';
import { FunnelChart } from './charts/FunnelChart';
import { Spinner } from '@/components/ui/Spinner';

function Card({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border bg-white p-4">
      <div className="text-xs uppercase tracking-wide text-slate-400">{label}</div>
      <div className="mt-1 text-2xl font-semibold text-slate-800">{value}</div>
    </div>
  );
}

export function DashboardPage() {
  const { data: summary, isLoading } = useSalesSummary();
  const { data: activity } = useActivityReport(30);
  if (isLoading || !summary) return <Spinner />;
  const fmt = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 0 });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Card label="Pipeline value" value={`$${fmt(summary.totalPipelineValue)}`} />
        <Card label="Weighted forecast" value={`$${fmt(summary.weightedForecast)}`} />
        <Card label="Deals won" value={fmt(summary.dealsWon)} />
        <Card label="Deals lost" value={fmt(summary.dealsLost)} />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-lg border bg-white p-4">
          <h2 className="mb-3 font-semibold">Pipeline value by stage</h2>
          <StageBarChart byStage={summary.byStage} />
        </div>
        <div className="rounded-lg border bg-white p-4">
          <h2 className="mb-3 font-semibold">Conversion funnel</h2>
          <FunnelChart byStage={summary.byStage} />
        </div>
        <div className="rounded-lg border bg-white p-4 lg:col-span-2">
          <h2 className="mb-3 font-semibold">Activity (last 30 days)</h2>
          {activity ? <ActivityLineChart timeline={activity.timeline} /> : <Spinner />}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 7: Verify** the dashboard renders cards + charts with seeded/created data. Commit.

```bash
git add client/src/features/reports
git commit -m "feat(client): reports dashboard with summary cards + recharts"
```

---

## Task 4.13: Frontend typecheck + build

- [ ] **Step 1: Typecheck + build**

Run: `cd client && npx tsc -b && npm run build`
Expected: build succeeds, no type errors.

- [ ] **Step 2: Run client tests**

Run: `cd client && npm test`
Expected: PASS.

- [ ] **Step 3: Commit any fixes**

```bash
git add -A && git commit -m "chore(client): phase 4 feature pages complete" --allow-empty
```

---

## Phase 4 Self-Review

- ✅ Contacts: list (full-text `q`, status filter, pagination, create drawer), detail (inline edit, related deals/tasks, comments, activity) (4.1–4.5).
- ✅ Companies: list/detail with associated contacts (4.6).
- ✅ Deals: kanban PipelineView with @hello-pangea/dnd, optimistic stage move → PATCH `/deals/:id/stage`, DealDetail slide-out, DealForm (4.7–4.9).
- ✅ Tasks: filterable list with quick status change, TaskDetail-style form, TaskCalendar month view colored by priority (4.10–4.11).
- ✅ Reports: summary cards + bar/funnel/line charts from `/reports` (4.12).
- ✅ Reusable CommentThread + ActivityFeed used across contact/company/deal (4.4).
- ⏭ Socket-driven live sync of these caches + toasts is Plan 05.
