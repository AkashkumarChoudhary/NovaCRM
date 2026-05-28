# NovaCRM — Phase 3: Frontend Foundation

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development or superpowers:executing-plans. Backend (Plans 01–02) should be running on `http://localhost:4000`. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Stand up the Vite + React 18 + TypeScript + Tailwind client with the auth flow (login/register), an axios instance that auto-refreshes access tokens, Zustand stores for auth + UI, a protected dashboard layout, and a reusable UI component kit.

**Architecture:** Access token lives in memory (Zustand) — never in localStorage; the refresh token is an httpOnly cookie the browser sends automatically. A single axios instance injects the access token and, on 401, transparently calls `/auth/refresh` once and retries. React Query owns all server state; Zustand owns only auth token/user and UI prefs.

**Tech Stack:** React 18, Vite, TypeScript, TailwindCSS, React Router v6, TanStack React Query v5, Zustand, axios, react-hook-form + zod, Vitest + Testing Library.

---

## Task 3.1: Scaffold the Vite client

**Files:**
- Create: `client/package.json`, `client/tsconfig.json`, `client/tsconfig.node.json`, `client/vite.config.ts`, `client/index.html`, `client/.gitignore`, `client/.env.example`, `client/.env`

- [ ] **Step 1: Create `client/package.json`**

```json
{
  "name": "novacrm-client",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "@hello-pangea/dnd": "^17.0.0",
    "@tanstack/react-query": "^5.59.0",
    "axios": "^1.7.7",
    "date-fns": "^4.1.0",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-hook-form": "^7.53.0",
    "@hookform/resolvers": "^3.9.0",
    "react-router-dom": "^6.27.0",
    "recharts": "^2.13.0",
    "socket.io-client": "^4.8.1",
    "zod": "^3.23.8",
    "zustand": "^5.0.0"
  },
  "devDependencies": {
    "@testing-library/jest-dom": "^6.6.0",
    "@testing-library/react": "^16.0.1",
    "@testing-library/user-event": "^14.5.2",
    "@types/react": "^18.3.11",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.2",
    "autoprefixer": "^10.4.20",
    "jsdom": "^25.0.1",
    "postcss": "^8.4.47",
    "tailwindcss": "^3.4.13",
    "typescript": "^5.6.3",
    "vite": "^5.4.9",
    "vitest": "^2.1.4"
  }
}
```

- [ ] **Step 2: Create `client/tsconfig.json` and `client/tsconfig.node.json`**

`tsconfig.json`:
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "resolveJsonModule": true,
    "types": ["vitest/globals", "@testing-library/jest-dom"],
    "baseUrl": "src",
    "paths": { "@/*": ["*"] }
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```
`tsconfig.node.json`:
```json
{
  "compilerOptions": { "composite": true, "module": "ESNext", "moduleResolution": "Bundler", "skipLibCheck": true },
  "include": ["vite.config.ts"]
}
```

- [ ] **Step 3: Create `client/vite.config.ts`**

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
  server: { port: 5173 },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['src/test/setup.ts'],
  },
});
```

- [ ] **Step 4: Create `client/index.html`**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>NovaCRM</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 5: Create `client/.gitignore`, `client/.env.example`, copy to `.env`**

`.gitignore`: `node_modules\ndist\n.env`
`.env.example` content is in the overview doc ("client/.env.example"). Then `cd client && cp .env.example .env`.

- [ ] **Step 6: Install**

Run: `cd client && npm install`
Expected: installs cleanly.

- [ ] **Step 7: Commit**

```bash
git add client/package.json client/tsconfig*.json client/vite.config.ts client/index.html client/.gitignore client/.env.example
git commit -m "chore(client): scaffold vite + react + ts project"
```

---

## Task 3.2: TailwindCSS setup

**Files:**
- Create: `client/tailwind.config.ts`, `client/postcss.config.js`, `client/src/index.css`

- [ ] **Step 1: Create `client/tailwind.config.ts`**

```ts
import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef2ff', 100: '#e0e7ff', 200: '#c7d2fe', 300: '#a5b4fc',
          400: '#818cf8', 500: '#6366f1', 600: '#4f46e5', 700: '#4338ca',
          800: '#3730a3', 900: '#312e81',
        },
      },
    },
  },
  plugins: [],
} satisfies Config;
```

- [ ] **Step 2: Create `client/postcss.config.js`**

```js
export default { plugins: { tailwindcss: {}, autoprefixer: {} } };
```

- [ ] **Step 3: Create `client/src/index.css`**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

:root { color-scheme: light; }
body { @apply bg-slate-50 text-slate-800 antialiased; }
```

- [ ] **Step 4: Commit**

```bash
git add client/tailwind.config.ts client/postcss.config.js client/src/index.css
git commit -m "chore(client): tailwind configuration with brand (indigo) palette"
```

---

## Task 3.3: Shared types + test setup

**Files:**
- Create: `client/src/types/index.ts`, `client/src/test/setup.ts`

- [ ] **Step 1: Create `client/src/types/index.ts` (mirror API DTOs)**

```ts
export type Role = 'ADMIN' | 'MANAGER' | 'SALES_REP';
export type ContactStatus = 'LEAD' | 'ACTIVE' | 'INACTIVE' | 'CUSTOMER';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH';
export type TaskStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export interface User {
  id: string; email: string; fullName: string; avatarUrl?: string | null;
  role: Role; isActive: boolean; managerId?: string | null; createdAt: string;
}

export interface Company {
  id: string; name: string; website?: string | null; industry?: string | null; size?: string | null;
  address: Record<string, unknown>; ownerId: string; customFields: Record<string, unknown>;
  createdAt: string; updatedAt: string; _count?: { contacts: number; deals: number };
}

export interface Contact {
  id: string; firstName: string; lastName: string; email?: string | null; phone?: string | null;
  jobTitle?: string | null; companyId?: string | null; company?: Pick<Company, 'id' | 'name'> | null;
  ownerId: string; owner?: Pick<User, 'id' | 'fullName'>; leadSource?: string | null;
  status: ContactStatus; customFields: Record<string, unknown>; notes?: string | null;
  createdAt: string; updatedAt: string;
}

export interface PipelineStage { id: string; name: string; orderIndex: number; color?: string | null; createdAt: string; }

export interface Deal {
  id: string; title: string; value: string | number; currency: string;
  pipelineStageId: string; pipelineStage?: PipelineStage;
  contactId?: string | null; contact?: Pick<Contact, 'id' | 'firstName' | 'lastName'> | null;
  companyId?: string | null; company?: Pick<Company, 'id' | 'name'> | null;
  ownerId: string; owner?: Pick<User, 'id' | 'fullName'>;
  expectedCloseDate?: string | null; probability: number;
  customFields: Record<string, unknown>; createdAt: string; updatedAt: string;
}

export interface Task {
  id: string; title: string; description?: string | null; dueDate?: string | null;
  priority: TaskPriority; status: TaskStatus; assignedToId: string;
  assignedTo?: Pick<User, 'id' | 'fullName' | 'avatarUrl'>;
  relatedContactId?: string | null; relatedDealId?: string | null; createdById: string;
  completedAt?: string | null; createdAt: string; updatedAt: string;
}

export interface Comment {
  id: string; userId: string; user?: Pick<User, 'id' | 'fullName' | 'avatarUrl'>;
  entityType: string; entityId: string; body: string; createdAt: string;
}

export interface ActivityLog {
  id: string; userId: string; user?: Pick<User, 'id' | 'fullName' | 'avatarUrl'>;
  entityType: string; entityId: string; action: string; changes: Record<string, unknown>; createdAt: string;
}

export interface Paginated<T> { data: T[]; meta: { page: number; pageSize: number; total: number }; }

export interface AuthResponse { accessToken: string; refreshToken: string; user: User; }
```

- [ ] **Step 2: Create `client/src/test/setup.ts`**

```ts
import '@testing-library/jest-dom/vitest';
```

- [ ] **Step 3: Commit**

```bash
git add client/src/types/index.ts client/src/test/setup.ts
git commit -m "chore(client): shared API types + test setup"
```

---

## Task 3.4: Auth + UI Zustand stores

**Files:**
- Create: `client/src/store/authStore.ts`, `client/src/store/uiStore.ts`
- Test: `client/src/store/authStore.test.ts`

- [ ] **Step 1: Write failing test `authStore.test.ts`**

```ts
import { describe, it, expect, beforeEach } from 'vitest';
import { useAuthStore } from './authStore';

describe('authStore', () => {
  beforeEach(() => useAuthStore.getState().clear());
  it('stores and clears the access token + user', () => {
    useAuthStore.getState().setAuth('tok', { id: 'u1', fullName: 'A', email: 'a@b.c', role: 'ADMIN', isActive: true, createdAt: '' });
    expect(useAuthStore.getState().accessToken).toBe('tok');
    expect(useAuthStore.getState().user?.role).toBe('ADMIN');
    useAuthStore.getState().clear();
    expect(useAuthStore.getState().accessToken).toBeNull();
    expect(useAuthStore.getState().user).toBeNull();
  });
});
```

- [ ] **Step 2: Run — expect FAIL.**

- [ ] **Step 3: Create `client/src/store/authStore.ts`**

```ts
import { create } from 'zustand';
import type { User } from '@/types';

interface AuthState {
  accessToken: string | null;
  user: User | null;
  setAuth: (accessToken: string, user: User) => void;
  setToken: (accessToken: string) => void;
  clear: () => void;
}

// Token kept in memory only (not persisted) — refresh cookie restores the session.
export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  user: null,
  setAuth: (accessToken, user) => set({ accessToken, user }),
  setToken: (accessToken) => set({ accessToken }),
  clear: () => set({ accessToken: null, user: null }),
}));
```

- [ ] **Step 4: Create `client/src/store/uiStore.ts`**

```ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface UiState {
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
    }),
    { name: 'novacrm-ui' },
  ),
);
```

- [ ] **Step 5: Run — expect PASS. Commit.**

```bash
cd client && npx vitest run src/store/authStore.test.ts
git add client/src/store
git commit -m "feat(client): auth (in-memory token) + ui zustand stores"
```

---

## Task 3.5: Axios instance with refresh interceptor

**Files:**
- Create: `client/src/lib/api.ts`, `client/src/lib/queryClient.ts`

- [ ] **Step 1: Create `client/src/lib/api.ts`**

```ts
import axios, { AxiosError, AxiosRequestConfig } from 'axios';
import { useAuthStore } from '@/store/authStore';

const API_URL = import.meta.env.VITE_API_URL as string;

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true, // send/receive httpOnly refresh cookie
});

// Attach access token from memory on every request.
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Single-flight refresh: on 401, try /auth/refresh once, then retry the original request.
let refreshing: Promise<string | null> | null = null;

async function doRefresh(): Promise<string | null> {
  try {
    const res = await axios.post(`${API_URL}/auth/refresh`, {}, { withCredentials: true });
    const token = res.data.accessToken as string;
    useAuthStore.getState().setAuth(token, res.data.user);
    return token;
  } catch {
    useAuthStore.getState().clear();
    return null;
  }
}

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as AxiosRequestConfig & { _retried?: boolean };
    const isAuthCall = original.url?.includes('/auth/');
    if (error.response?.status === 401 && original && !original._retried && !isAuthCall) {
      original._retried = true;
      refreshing = refreshing ?? doRefresh();
      const token = await refreshing;
      refreshing = null;
      if (token) {
        original.headers = { ...original.headers, Authorization: `Bearer ${token}` };
        return api(original);
      }
    }
    return Promise.reject(error);
  },
);
```

- [ ] **Step 2: Create `client/src/lib/queryClient.ts`**

```ts
import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false, staleTime: 30_000 },
  },
});
```

- [ ] **Step 3: Commit**

```bash
git add client/src/lib/api.ts client/src/lib/queryClient.ts
git commit -m "feat(client): axios instance with single-flight refresh + react-query client"
```

---

## Task 3.6: UI component kit

**Files:**
- Create: `client/src/lib/cn.ts`, `client/src/components/ui/{Button,Input,Modal,Drawer,Badge,Avatar,Spinner,Table}.tsx`
- Test: `client/src/components/ui/Button.test.tsx`

- [ ] **Step 1: Create `client/src/lib/cn.ts`**

```ts
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}
```

- [ ] **Step 2: Create `client/src/components/ui/Button.tsx`**

```tsx
import { ButtonHTMLAttributes, forwardRef } from 'react';
import { cn } from '@/lib/cn';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}

const variants: Record<Variant, string> = {
  primary: 'bg-brand-600 text-white hover:bg-brand-700 disabled:bg-brand-300',
  secondary: 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50',
  ghost: 'bg-transparent text-slate-600 hover:bg-slate-100',
  danger: 'bg-red-600 text-white hover:bg-red-700',
};
const sizes: Record<Size, string> = { sm: 'px-2.5 py-1.5 text-sm', md: 'px-4 py-2 text-sm' };

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', loading, className, children, disabled, ...rest }, ref) => (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn('inline-flex items-center justify-center gap-2 rounded-md font-medium transition disabled:cursor-not-allowed', variants[variant], sizes[size], className)}
      {...rest}
    >
      {loading && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
      {children}
    </button>
  ),
);
Button.displayName = 'Button';
```

- [ ] **Step 3: Create `client/src/components/ui/Input.tsx`**

```tsx
import { InputHTMLAttributes, forwardRef } from 'react';
import { cn } from '@/lib/cn';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(({ label, error, className, id, ...rest }, ref) => (
  <div className="flex flex-col gap-1">
    {label && <label htmlFor={id} className="text-sm font-medium text-slate-700">{label}</label>}
    <input
      ref={ref}
      id={id}
      className={cn('rounded-md border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-brand-500', error ? 'border-red-400' : 'border-slate-300', className)}
      {...rest}
    />
    {error && <span className="text-xs text-red-600">{error}</span>}
  </div>
));
Input.displayName = 'Input';
```

- [ ] **Step 4: Create `client/src/components/ui/Modal.tsx`**

```tsx
import { ReactNode, useEffect } from 'react';

interface ModalProps { open: boolean; onClose: () => void; title?: string; children: ReactNode; }

export function Modal({ open, onClose, title, children }: ModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    if (open) document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="w-full max-w-lg rounded-lg bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
        {title && <div className="border-b px-5 py-3 text-lg font-semibold">{title}</div>}
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Create `client/src/components/ui/Drawer.tsx`**

```tsx
import { ReactNode, useEffect } from 'react';
import { cn } from '@/lib/cn';

interface DrawerProps { open: boolean; onClose: () => void; title?: string; children: ReactNode; width?: string; }

export function Drawer({ open, onClose, title, children, width = 'max-w-xl' }: DrawerProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    if (open) document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  return (
    <div className={cn('fixed inset-0 z-50', open ? '' : 'pointer-events-none')}>
      <div className={cn('absolute inset-0 bg-black/40 transition-opacity', open ? 'opacity-100' : 'opacity-0')} onClick={onClose} />
      <aside className={cn('absolute right-0 top-0 h-full w-full bg-white shadow-xl transition-transform', width, open ? 'translate-x-0' : 'translate-x-full')}>
        <div className="flex items-center justify-between border-b px-5 py-3">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">✕</button>
        </div>
        <div className="h-[calc(100%-3.5rem)] overflow-y-auto p-5">{children}</div>
      </aside>
    </div>
  );
}
```

- [ ] **Step 6: Create `client/src/components/ui/Badge.tsx`**

```tsx
import { ReactNode } from 'react';
import { cn } from '@/lib/cn';

type Tone = 'gray' | 'blue' | 'green' | 'red' | 'amber' | 'indigo';
const tones: Record<Tone, string> = {
  gray: 'bg-slate-100 text-slate-700', blue: 'bg-blue-100 text-blue-700',
  green: 'bg-green-100 text-green-700', red: 'bg-red-100 text-red-700',
  amber: 'bg-amber-100 text-amber-700', indigo: 'bg-brand-100 text-brand-700',
};
export function Badge({ tone = 'gray', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={cn('inline-flex rounded-full px-2 py-0.5 text-xs font-medium', tones[tone])}>{children}</span>;
}
```

- [ ] **Step 7: Create `client/src/components/ui/Avatar.tsx`**

```tsx
import { cn } from '@/lib/cn';

function initials(name: string) {
  return name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase();
}
export function Avatar({ name, src, size = 32 }: { name: string; src?: string | null; size?: number }) {
  if (src) return <img src={src} alt={name} className="rounded-full object-cover" style={{ width: size, height: size }} />;
  return (
    <span className={cn('inline-flex items-center justify-center rounded-full bg-brand-100 font-medium text-brand-700')}
      style={{ width: size, height: size, fontSize: size * 0.4 }}>
      {initials(name)}
    </span>
  );
}
```

- [ ] **Step 8: Create `client/src/components/ui/Spinner.tsx`**

```tsx
export function Spinner({ className = '' }: { className?: string }) {
  return <span className={`inline-block h-5 w-5 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600 ${className}`} />;
}
```

- [ ] **Step 9: Create `client/src/components/ui/Table.tsx`**

```tsx
import { ReactNode } from 'react';

export function Table({ children }: { children: ReactNode }) {
  return <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white"><table className="w-full text-sm">{children}</table></div>;
}
export function THead({ children }: { children: ReactNode }) {
  return <thead className="border-b bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">{children}</thead>;
}
export function TR({ children, onClick }: { children: ReactNode; onClick?: () => void }) {
  return <tr onClick={onClick} className={`border-b last:border-0 ${onClick ? 'cursor-pointer hover:bg-slate-50' : ''}`}>{children}</tr>;
}
export function TH({ children }: { children: ReactNode }) { return <th className="px-4 py-2 font-medium">{children}</th>; }
export function TD({ children }: { children: ReactNode }) { return <td className="px-4 py-3">{children}</td>; }
```

- [ ] **Step 10: Write failing test `Button.test.tsx`**

```tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from './Button';

describe('Button', () => {
  it('renders label and fires onClick', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save</Button>);
    await userEvent.click(screen.getByText('Save'));
    expect(onClick).toHaveBeenCalledOnce();
  });
  it('is disabled while loading', () => {
    render(<Button loading>Save</Button>);
    expect(screen.getByRole('button')).toBeDisabled();
  });
});
```

- [ ] **Step 11: Run — expect PASS. Commit.**

```bash
cd client && npx vitest run src/components/ui/Button.test.tsx
git add client/src/lib/cn.ts client/src/components/ui
git commit -m "feat(client): reusable UI kit (Button, Input, Modal, Drawer, Badge, Avatar, Spinner, Table)"
```

---

## Task 3.7: Toast system

**Files:**
- Create: `client/src/components/ui/Toast.tsx`, `client/src/store/toastStore.ts`

- [ ] **Step 1: Create `client/src/store/toastStore.ts`**

```ts
import { create } from 'zustand';

export interface Toast { id: number; message: string; tone: 'info' | 'success' | 'error'; }
let nextId = 1;

interface ToastState {
  toasts: Toast[];
  push: (message: string, tone?: Toast['tone']) => void;
  dismiss: (id: number) => void;
}

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  push: (message, tone = 'info') => {
    const id = nextId++;
    set((s) => ({ toasts: [...s.toasts, { id, message, tone }] }));
    setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 4000);
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
```

- [ ] **Step 2: Create `client/src/components/ui/Toast.tsx`**

```tsx
import { useToastStore } from '@/store/toastStore';
import { cn } from '@/lib/cn';

const tones = { info: 'bg-slate-800', success: 'bg-green-600', error: 'bg-red-600' } as const;

export function ToastViewport() {
  const { toasts, dismiss } = useToastStore();
  return (
    <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2">
      {toasts.map((t) => (
        <div key={t.id} onClick={() => dismiss(t.id)}
          className={cn('cursor-pointer rounded-md px-4 py-2 text-sm text-white shadow-lg', tones[t.tone])}>
          {t.message}
        </div>
      ))}
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add client/src/store/toastStore.ts client/src/components/ui/Toast.tsx
git commit -m "feat(client): toast store + viewport"
```

---

## Task 3.8: Auth feature (api, hooks, login/register pages)

**Files:**
- Create: `client/src/features/auth/api.ts`, `hooks.ts`, `LoginPage.tsx`, `RegisterPage.tsx`, `client/src/hooks/useAuth.ts`

- [ ] **Step 1: Create `client/src/features/auth/api.ts`**

```ts
import { api } from '@/lib/api';
import type { AuthResponse, User, Role } from '@/types';

export const authApi = {
  login: (email: string, password: string) =>
    api.post<AuthResponse>('/auth/login', { email, password }).then((r) => r.data),
  logout: () => api.post('/auth/logout').then(() => undefined),
  me: () => api.get<User>('/auth/me').then((r) => r.data),
  register: (input: { email: string; password: string; fullName: string; role: Role; managerId?: string }) =>
    api.post<User>('/auth/register', input).then((r) => r.data),
};
```

- [ ] **Step 2: Create `client/src/features/auth/hooks.ts`**

```ts
import { useMutation } from '@tanstack/react-query';
import { authApi } from './api';
import { useAuthStore } from '@/store/authStore';
import { queryClient } from '@/lib/queryClient';

export function useLogin() {
  const setAuth = useAuthStore((s) => s.setAuth);
  return useMutation({
    mutationFn: (vars: { email: string; password: string }) => authApi.login(vars.email, vars.password),
    onSuccess: (data) => setAuth(data.accessToken, data.user),
  });
}

export function useLogout() {
  const clear = useAuthStore((s) => s.clear);
  return useMutation({
    mutationFn: () => authApi.logout(),
    onSettled: () => { clear(); queryClient.clear(); },
  });
}

export function useRegister() {
  return useMutation({ mutationFn: authApi.register });
}
```

- [ ] **Step 3: Create `client/src/hooks/useAuth.ts` (silent session bootstrap)**

```ts
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';

/** On app load, try to restore a session via the refresh cookie. */
export function useBootstrapAuth() {
  const [ready, setReady] = useState(false);
  const setAuth = useAuthStore((s) => s.setAuth);
  const clear = useAuthStore((s) => s.clear);
  useEffect(() => {
    (async () => {
      try {
        const res = await api.post('/auth/refresh');
        setAuth(res.data.accessToken, res.data.user);
      } catch {
        clear();
      } finally {
        setReady(true);
      }
    })();
  }, [setAuth, clear]);
  return ready;
}
```

- [ ] **Step 4: Create `client/src/features/auth/LoginPage.tsx`**

```tsx
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';
import { useLogin } from './hooks';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

const schema = z.object({ email: z.string().email(), password: z.string().min(1) });
type FormData = z.infer<typeof schema>;

export function LoginPage() {
  const navigate = useNavigate();
  const login = useLogin();
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = handleSubmit(async (data) => {
    await login.mutateAsync(data);
    navigate('/');
  });

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-50 to-slate-100">
      <form onSubmit={onSubmit} className="w-full max-w-sm space-y-4 rounded-xl bg-white p-8 shadow-lg">
        <h1 className="text-center text-2xl font-bold text-brand-700">NovaCRM</h1>
        <Input id="email" label="Email" type="email" {...register('email')} error={errors.email?.message} />
        <Input id="password" label="Password" type="password" {...register('password')} error={errors.password?.message} />
        {login.isError && <p className="text-sm text-red-600">Invalid email or password.</p>}
        <Button type="submit" className="w-full" loading={login.isPending}>Sign in</Button>
      </form>
    </div>
  );
}
```

- [ ] **Step 5: Create `client/src/features/auth/RegisterPage.tsx` (admin-only — reachable from Admin area)**

```tsx
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRegister } from './hooks';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useToastStore } from '@/store/toastStore';

const schema = z.object({
  fullName: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(['ADMIN', 'MANAGER', 'SALES_REP']),
});
type FormData = z.infer<typeof schema>;

export function RegisterPage() {
  const register = useRegister();
  const push = useToastStore((s) => s.push);
  const form = useForm<FormData>({ resolver: zodResolver(schema), defaultValues: { role: 'SALES_REP' } });

  const onSubmit = form.handleSubmit(async (data) => {
    await register.mutateAsync(data);
    push('User created', 'success');
    form.reset();
  });

  return (
    <form onSubmit={onSubmit} className="max-w-md space-y-4">
      <h2 className="text-xl font-semibold">Create a user</h2>
      <Input id="fullName" label="Full name" {...form.register('fullName')} error={form.formState.errors.fullName?.message} />
      <Input id="email" label="Email" type="email" {...form.register('email')} error={form.formState.errors.email?.message} />
      <Input id="password" label="Temp password" type="password" {...form.register('password')} error={form.formState.errors.password?.message} />
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-slate-700">Role</label>
        <select className="rounded-md border border-slate-300 px-3 py-2 text-sm" {...form.register('role')}>
          <option value="SALES_REP">Sales Rep</option>
          <option value="MANAGER">Manager</option>
          <option value="ADMIN">Admin</option>
        </select>
      </div>
      <Button type="submit" loading={register.isPending}>Create user</Button>
    </form>
  );
}
```

- [ ] **Step 6: Commit**

```bash
git add client/src/features/auth client/src/hooks/useAuth.ts
git commit -m "feat(client): auth api, hooks, login + register pages"
```

---

## Task 3.9: ProtectedRoute + DashboardLayout

**Files:**
- Create: `client/src/routes/ProtectedRoute.tsx`, `client/src/layouts/DashboardLayout.tsx`

- [ ] **Step 1: Create `client/src/routes/ProtectedRoute.tsx`**

```tsx
import { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import type { Role } from '@/types';

export function ProtectedRoute({ children, roles }: { children: ReactNode; roles?: Role[] }) {
  const { accessToken, user } = useAuthStore();
  if (!accessToken) return <Navigate to="/login" replace />;
  if (roles && user && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return <>{children}</>;
}
```

- [ ] **Step 2: Create `client/src/layouts/DashboardLayout.tsx`**

```tsx
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { useLogout } from '@/features/auth/hooks';
import { Avatar } from '@/components/ui/Avatar';
import { cn } from '@/lib/cn';

const nav = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/contacts', label: 'Contacts' },
  { to: '/companies', label: 'Companies' },
  { to: '/deals', label: 'Deals' },
  { to: '/tasks', label: 'Tasks' },
  { to: '/reports', label: 'Reports' },
  { to: '/admin', label: 'Admin', roles: ['ADMIN'] as const },
];

export function DashboardLayout() {
  const { user } = useAuthStore();
  const { sidebarCollapsed, toggleSidebar } = useUiStore();
  const logout = useLogout();
  const navigate = useNavigate();

  const onLogout = async () => { await logout.mutateAsync(); navigate('/login'); };

  return (
    <div className="flex min-h-screen">
      <aside className={cn('flex flex-col border-r bg-white transition-all', sidebarCollapsed ? 'w-16' : 'w-60')}>
        <div className="flex h-14 items-center px-4 text-lg font-bold text-brand-700">{sidebarCollapsed ? 'N' : 'NovaCRM'}</div>
        <nav className="flex-1 space-y-1 px-2">
          {nav.filter((n) => !n.roles || (user && n.roles.includes(user.role as 'ADMIN'))).map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end}
              className={({ isActive }) => cn('block rounded-md px-3 py-2 text-sm font-medium', isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100')}>
              {sidebarCollapsed ? n.label[0] : n.label}
            </NavLink>
          ))}
        </nav>
        <button onClick={toggleSidebar} className="m-2 rounded-md px-3 py-2 text-sm text-slate-500 hover:bg-slate-100">
          {sidebarCollapsed ? '»' : '« Collapse'}
        </button>
      </aside>
      <div className="flex flex-1 flex-col">
        <header className="flex h-14 items-center justify-end gap-3 border-b bg-white px-6">
          <Avatar name={user?.fullName ?? '?'} src={user?.avatarUrl} />
          <span className="text-sm font-medium">{user?.fullName}</span>
          <button onClick={onLogout} className="text-sm text-slate-500 hover:text-red-600">Logout</button>
        </header>
        <main className="flex-1 overflow-y-auto p-6"><Outlet /></main>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add client/src/routes/ProtectedRoute.tsx client/src/layouts/DashboardLayout.tsx
git commit -m "feat(client): protected route + dashboard layout with sidebar/topbar"
```

---

## Task 3.10: App router + main entry

**Files:**
- Create: `client/src/App.tsx`, `client/src/main.tsx`
- Create stub pages so routes resolve: `client/src/features/contacts/ContactList.tsx` (placeholder), etc. — replaced in Plan 04.

- [ ] **Step 1: Create placeholder page components** (each just renders its name) for: ContactList, CompanyList, PipelineView, TaskList, DashboardPage, and an `AdminPage`. Example `client/src/features/reports/DashboardPage.tsx`:

```tsx
export function DashboardPage() { return <h1 className="text-2xl font-semibold">Dashboard</h1>; }
```
Create equivalents: `features/contacts/ContactList.tsx` (`ContactList`), `features/companies/CompanyList.tsx` (`CompanyList`), `features/deals/PipelineView.tsx` (`PipelineView`), `features/tasks/TaskList.tsx` (`TaskList`), `features/admin/AdminPage.tsx` (`AdminPage`). These are replaced with real implementations in Plans 04–05.

- [ ] **Step 2: Create `client/src/App.tsx`**

```tsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { LoginPage } from '@/features/auth/LoginPage';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { useBootstrapAuth } from '@/hooks/useAuth';
import { Spinner } from '@/components/ui/Spinner';
import { ToastViewport } from '@/components/ui/Toast';
import { DashboardPage } from '@/features/reports/DashboardPage';
import { ContactList } from '@/features/contacts/ContactList';
import { CompanyList } from '@/features/companies/CompanyList';
import { PipelineView } from '@/features/deals/PipelineView';
import { TaskList } from '@/features/tasks/TaskList';
import { AdminPage } from '@/features/admin/AdminPage';

export function App() {
  const ready = useBootstrapAuth();
  if (!ready) return <div className="flex min-h-screen items-center justify-center"><Spinner /></div>;
  return (
    <BrowserRouter>
      <ToastViewport />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
          <Route index element={<DashboardPage />} />
          <Route path="contacts" element={<ContactList />} />
          <Route path="companies" element={<CompanyList />} />
          <Route path="deals" element={<PipelineView />} />
          <Route path="tasks" element={<TaskList />} />
          <Route path="reports" element={<DashboardPage />} />
          <Route path="admin/*" element={<ProtectedRoute roles={['ADMIN']}><AdminPage /></ProtectedRoute>} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
```

- [ ] **Step 3: Create `client/src/main.tsx`**

```tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import { App } from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </React.StrictMode>,
);
```

- [ ] **Step 4: Run the dev server and verify login flow end-to-end**

Run: `cd client && npm run dev` (backend must be running + seeded).
Manual check: visit `http://localhost:5173`, get redirected to `/login`, sign in with `admin@novacrm.dev / Admin123!`, land on the dashboard with the sidebar. Refresh the page → session persists via the refresh cookie.

- [ ] **Step 5: Typecheck**

Run: `cd client && npx tsc -b`
Expected: no errors.

- [ ] **Step 6: Commit**

```bash
git add client/src/App.tsx client/src/main.tsx client/src/features
git commit -m "feat(client): app router, entry, and auth-protected shell"
```

---

## Phase 3 Self-Review

- ✅ Vite + React + TS + Tailwind set up with brand (indigo) palette (3.1–3.2).
- ✅ Access token in memory; refresh via httpOnly cookie + axios single-flight interceptor; silent bootstrap on load (3.4, 3.5, 3.8).
- ✅ Login + admin Register pages with react-hook-form + zod (3.8).
- ✅ DashboardLayout (sidebar nav incl. role-gated Admin, topbar user menu + logout) (3.9).
- ✅ ProtectedRoute redirects unauthenticated → /login and role-gates Admin (3.9, 3.10).
- ✅ Reusable UI kit + toast system (3.6, 3.7).
