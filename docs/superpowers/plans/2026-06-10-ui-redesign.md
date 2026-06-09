# NovaCRM UI Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rework the NovaCRM client into a modern minimal SaaS UI (Linear/Attio-inspired): Inter typography, lucide icons, polished primitives, proper empty/loading states, a functional app-shell header, GSAP dashboard entrance, and a lazy-loaded three.js login background.

**Architecture:** Frontend-only (`/client`). The design lives in upgraded `components/ui/*` primitives plus six new ones (Select, EmptyState, Pagination, PageHeader, Skeleton, Menu); pages are then restyled to consume them. Animation is accent-only: GSAP on the dashboard, three.js on the auth page (code-split), CSS transitions everywhere else, all gated on `prefers-reduced-motion`.

**Tech Stack:** React 18, Vite, Tailwind 3, lucide-react, @fontsource-variable/inter, gsap, three (lazy), Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-06-10-ui-redesign-design.md`

**Working directory for all commands:** `client/` unless stated otherwise.

---

### Task 1: Dependencies + design tokens

**Files:**
- Modify: `client/package.json` (via npm install)
- Modify: `client/tailwind.config.ts`
- Modify: `client/src/index.css`
- Modify: `client/src/main.tsx`

- [ ] **Step 1: Install dependencies**

```bash
cd client
npm install lucide-react gsap three @fontsource-variable/inter
npm install -D @types/three
```

Expected: package.json gains the 4 deps + 1 devDep; no peer-dep errors.

- [ ] **Step 2: Replace `client/tailwind.config.ts`**

```ts
import type { Config } from 'tailwindcss';
import defaultTheme from 'tailwindcss/defaultTheme';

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
      fontFamily: {
        sans: ['"Inter Variable"', ...defaultTheme.fontFamily.sans],
      },
      boxShadow: {
        card: '0 1px 2px 0 rgb(15 23 42 / 0.04), 0 1px 3px 0 rgb(15 23 42 / 0.06)',
        pop: '0 4px 6px -1px rgb(15 23 42 / 0.08), 0 10px 15px -3px rgb(15 23 42 / 0.10)',
      },
      keyframes: {
        'toast-in': {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'toast-in': 'toast-in 200ms ease-out',
      },
    },
  },
  plugins: [],
} satisfies Config;
```

- [ ] **Step 3: Replace `client/src/index.css`**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

:root { color-scheme: light; }
body { @apply bg-slate-50 text-slate-800 antialiased; }

@layer base {
  :focus-visible {
    @apply outline-none ring-2 ring-brand-500 ring-offset-1;
  }
}
```

- [ ] **Step 4: Import the Inter font in `client/src/main.tsx`**

Add as the FIRST import line:

```ts
import '@fontsource-variable/inter';
```

(rest of the file unchanged)

- [ ] **Step 5: Verify**

Run: `npm run test && npm run build`
Expected: all existing tests pass; build succeeds.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat(client): design tokens — Inter font, card shadows, focus rings, animation deps"
```

---

### Task 2: Control primitives — Button, Input, Select, Badge

**Files:**
- Modify: `client/src/components/ui/Button.tsx`
- Modify: `client/src/components/ui/Input.tsx`
- Create: `client/src/components/ui/Select.tsx`
- Test: `client/src/components/ui/Select.test.tsx`
- Modify: `client/src/components/ui/Badge.tsx`

- [ ] **Step 1: Write the failing test for Select**

`client/src/components/ui/Select.test.tsx`:

```tsx
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Select } from './Select';

describe('Select', () => {
  it('renders a labeled native select with options', () => {
    render(
      <Select id="status" label="Status">
        <option value="">All statuses</option>
        <option value="LEAD">LEAD</option>
      </Select>,
    );
    expect(screen.getByLabelText('Status')).toBeInTheDocument();
    expect(screen.getByRole('combobox')).toBeInTheDocument();
  });

  it('shows an error message', () => {
    render(
      <Select id="s" label="Stage" error="Required">
        <option value="">—</option>
      </Select>,
    );
    expect(screen.getByText('Required')).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run src/components/ui/Select.test.tsx`
Expected: FAIL — cannot resolve `./Select`.

- [ ] **Step 3: Create `client/src/components/ui/Select.tsx`**

```tsx
import { ReactNode, SelectHTMLAttributes, forwardRef } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  children: ReactNode;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, className, id, children, ...rest }, ref) => (
    <div className="flex flex-col gap-1.5">
      {label && <label htmlFor={id} className="text-sm font-medium text-slate-700">{label}</label>}
      <div className="relative">
        <select
          ref={ref}
          id={id}
          className={cn(
            'h-9 w-full appearance-none rounded-lg border bg-white pl-3 pr-9 text-sm shadow-sm transition-colors focus:border-brand-500',
            error ? 'border-red-400' : 'border-slate-300',
            className,
          )}
          {...rest}
        >
          {children}
        </select>
        <ChevronDown aria-hidden className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      </div>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  ),
);
Select.displayName = 'Select';
```

- [ ] **Step 4: Run the Select test — expect PASS**

Run: `npx vitest run src/components/ui/Select.test.tsx`

- [ ] **Step 5: Replace `client/src/components/ui/Button.tsx`** (adds `icon` prop, active states, height-based sizing)

```tsx
import { ButtonHTMLAttributes, ReactNode, forwardRef } from 'react';
import { cn } from '@/lib/cn';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
}

const variants: Record<Variant, string> = {
  primary: 'bg-brand-600 text-white shadow-sm hover:bg-brand-700 active:bg-brand-800 disabled:bg-brand-300',
  secondary: 'bg-white text-slate-700 border border-slate-300 shadow-sm hover:bg-slate-50 active:bg-slate-100',
  ghost: 'bg-transparent text-slate-600 hover:bg-slate-100 active:bg-slate-200',
  danger: 'bg-red-600 text-white shadow-sm hover:bg-red-700 active:bg-red-800',
};
const sizes: Record<Size, string> = { sm: 'h-8 px-2.5 text-sm', md: 'h-9 px-4 text-sm' };

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', loading, icon, className, children, disabled, ...rest }, ref) => (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-colors disabled:cursor-not-allowed [&_svg]:h-4 [&_svg]:w-4',
        variants[variant],
        sizes[size],
        className,
      )}
      {...rest}
    >
      {loading ? (
        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
      ) : (
        icon
      )}
      {children}
    </button>
  ),
);
Button.displayName = 'Button';
```

- [ ] **Step 6: Replace `client/src/components/ui/Input.tsx`** (adds `icon` prop)

```tsx
import { InputHTMLAttributes, ReactNode, forwardRef } from 'react';
import { cn } from '@/lib/cn';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, icon, className, id, ...rest }, ref) => (
    <div className="flex flex-col gap-1.5">
      {label && <label htmlFor={id} className="text-sm font-medium text-slate-700">{label}</label>}
      <div className="relative">
        {icon && (
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 [&_svg]:h-4 [&_svg]:w-4">
            {icon}
          </span>
        )}
        <input
          ref={ref}
          id={id}
          className={cn(
            'h-9 w-full rounded-lg border bg-white px-3 text-sm shadow-sm transition-colors placeholder:text-slate-400 focus:border-brand-500',
            icon && 'pl-9',
            error ? 'border-red-400' : 'border-slate-300',
            className,
          )}
          {...rest}
        />
      </div>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  ),
);
Input.displayName = 'Input';
```

- [ ] **Step 7: Replace `client/src/components/ui/Badge.tsx`** (softer tints + inset ring)

```tsx
import { ReactNode } from 'react';
import { cn } from '@/lib/cn';

type Tone = 'gray' | 'blue' | 'green' | 'red' | 'amber' | 'indigo';
const tones: Record<Tone, string> = {
  gray: 'bg-slate-100 text-slate-700 ring-slate-500/10',
  blue: 'bg-blue-50 text-blue-700 ring-blue-600/10',
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-600/10',
  red: 'bg-red-50 text-red-700 ring-red-600/10',
  amber: 'bg-amber-50 text-amber-700 ring-amber-600/10',
  indigo: 'bg-brand-50 text-brand-700 ring-brand-600/10',
};
export function Badge({ tone = 'gray', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset', tones[tone])}>
      {children}
    </span>
  );
}
```

- [ ] **Step 8: Run the full test suite and typecheck**

Run: `npx tsc -b && npm run test`
Expected: PASS (existing Button/Modal tests are behavioral and unaffected).

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat(client): upgraded Button/Input/Badge + new Select primitive"
```

---

### Task 3: Layout primitives — PageHeader, EmptyState, Pagination, Skeleton

**Files:**
- Create: `client/src/components/ui/PageHeader.tsx`
- Create: `client/src/components/ui/EmptyState.tsx`
- Create: `client/src/components/ui/Pagination.tsx`
- Create: `client/src/components/ui/Skeleton.tsx`
- Test: `client/src/components/ui/Pagination.test.tsx`
- Test: `client/src/components/ui/EmptyState.test.tsx`

- [ ] **Step 1: Write failing tests**

`client/src/components/ui/Pagination.test.tsx`:

```tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Pagination } from './Pagination';

describe('Pagination', () => {
  it('renders nothing when everything fits on one page', () => {
    const { container } = render(
      <Pagination page={1} pageSize={20} total={12} onPageChange={vi.fn()} label="contacts" />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('shows range and navigates', async () => {
    const onPageChange = vi.fn();
    render(<Pagination page={2} pageSize={20} total={45} onPageChange={onPageChange} label="contacts" />);
    expect(screen.getByText('21–40 of 45 contacts')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(onPageChange).toHaveBeenCalledWith(3);
    await userEvent.click(screen.getByRole('button', { name: 'Previous page' }));
    expect(onPageChange).toHaveBeenCalledWith(1);
  });
});
```

`client/src/components/ui/EmptyState.test.tsx`:

```tsx
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Inbox } from 'lucide-react';
import { EmptyState } from './EmptyState';

describe('EmptyState', () => {
  it('renders title, description and action', () => {
    render(
      <EmptyState
        icon={Inbox}
        title="No contacts yet"
        description="Create your first contact to get started."
        action={<button>New contact</button>}
      />,
    );
    expect(screen.getByText('No contacts yet')).toBeInTheDocument();
    expect(screen.getByText('Create your first contact to get started.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'New contact' })).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run them to verify they fail**

Run: `npx vitest run src/components/ui/Pagination.test.tsx src/components/ui/EmptyState.test.tsx`
Expected: FAIL — modules not found.

- [ ] **Step 3: Create the four components**

`client/src/components/ui/PageHeader.tsx`:

```tsx
import { ReactNode } from 'react';

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
        {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}
```

`client/src/components/ui/EmptyState.tsx`:

```tsx
import { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
        <Icon className="h-6 w-6" aria-hidden />
      </span>
      <h3 className="mt-1 text-sm font-semibold text-slate-900">{title}</h3>
      {description && <p className="max-w-sm text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
```

`client/src/components/ui/Pagination.tsx`:

```tsx
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './Button';

interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  label?: string;
}

export function Pagination({ page, pageSize, total, onPageChange, label = 'items' }: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (totalPages <= 1) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  return (
    <div className="flex items-center justify-between text-sm text-slate-500">
      <span>{from}–{to} of {total.toLocaleString()} {label}</span>
      <div className="flex items-center gap-1">
        <Button variant="secondary" size="sm" aria-label="Previous page" disabled={page <= 1}
          onClick={() => onPageChange(page - 1)} icon={<ChevronLeft />} />
        <span className="px-2 tabular-nums">{page} / {totalPages}</span>
        <Button variant="secondary" size="sm" aria-label="Next page" disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)} icon={<ChevronRight />} />
      </div>
    </div>
  );
}
```

`client/src/components/ui/Skeleton.tsx`:

```tsx
import { cn } from '@/lib/cn';

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-md bg-slate-200/80', className)} />;
}

export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Loading" className="space-y-2 rounded-xl border border-slate-200 bg-white p-4 shadow-card">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-9 w-full" />
      ))}
    </div>
  );
}

export function CardSkeleton({ className }: { className?: string }) {
  return (
    <div role="status" aria-label="Loading" className={cn('rounded-xl border border-slate-200 bg-white p-5 shadow-card', className)}>
      <Skeleton className="h-4 w-24" />
      <Skeleton className="mt-3 h-7 w-32" />
    </div>
  );
}
```

- [ ] **Step 4: Run tests — expect PASS**

Run: `npx vitest run src/components/ui/Pagination.test.tsx src/components/ui/EmptyState.test.tsx`

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(client): PageHeader, EmptyState, Pagination, Skeleton primitives"
```

---

### Task 4: Menu (dropdown) primitive

**Files:**
- Create: `client/src/components/ui/Menu.tsx`
- Test: `client/src/components/ui/Menu.test.tsx`

- [ ] **Step 1: Write the failing test**

`client/src/components/ui/Menu.test.tsx`:

```tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Menu, MenuItem } from './Menu';

function setup(onSelect = vi.fn()) {
  render(
    <div>
      <Menu label="Open menu" trigger={() => <span>Open</span>}>
        <MenuItem onSelect={onSelect}>First item</MenuItem>
      </Menu>
      <button>outside</button>
    </div>,
  );
  return onSelect;
}

describe('Menu', () => {
  it('opens on click and fires item onSelect, then closes', async () => {
    const onSelect = setup();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }));
    expect(screen.getByRole('menu')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('menuitem', { name: 'First item' }));
    expect(onSelect).toHaveBeenCalledOnce();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('closes on Escape and on outside click', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }));
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }));
    await userEvent.click(screen.getByRole('button', { name: 'outside' }));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run src/components/ui/Menu.test.tsx`
Expected: FAIL — module not found.

- [ ] **Step 3: Create `client/src/components/ui/Menu.tsx`**

```tsx
import { ReactNode, useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';

interface MenuProps {
  label: string;
  trigger: (props: { open: boolean }) => ReactNode;
  children: ReactNode;
  align?: 'left' | 'right';
  triggerClassName?: string;
}

export function Menu({ label, trigger, children, align = 'right', triggerClassName }: MenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        className={cn('inline-flex items-center gap-2 rounded-lg transition-colors hover:bg-slate-100', triggerClassName)}
        onClick={() => setOpen((o) => !o)}
      >
        {trigger({ open })}
      </button>
      {open && (
        <div
          role="menu"
          className={cn(
            'absolute z-50 mt-2 min-w-[12rem] overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-pop',
            align === 'right' ? 'right-0' : 'left-0',
          )}
          onClick={() => setOpen(false)}
        >
          {children}
        </div>
      )}
    </div>
  );
}

export function MenuItem({ icon, children, onSelect }: { icon?: ReactNode; children: ReactNode; onSelect: () => void }) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onSelect}
      className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm text-slate-700 transition-colors hover:bg-slate-50 [&_svg]:h-4 [&_svg]:w-4 [&_svg]:text-slate-400"
    >
      {icon}
      {children}
    </button>
  );
}
```

- [ ] **Step 4: Run the test — expect PASS**

Run: `npx vitest run src/components/ui/Menu.test.tsx`

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(client): Menu dropdown primitive with click-outside and Escape handling"
```

---

### Task 5: Surface primitives — Table, Modal, Drawer, Avatar, Toast, ErrorState

**Files:**
- Modify: `client/src/components/ui/Table.tsx`
- Modify: `client/src/components/ui/Modal.tsx`
- Modify: `client/src/components/ui/Drawer.tsx`
- Modify: `client/src/components/ui/Avatar.tsx`
- Modify: `client/src/components/ui/Toast.tsx`
- Modify: `client/src/components/ui/ErrorState.tsx`

- [ ] **Step 1: Replace `client/src/components/ui/Table.tsx`**

```tsx
import { ReactNode } from 'react';

export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-card">
      <table className="w-full text-sm">{children}</table>
    </div>
  );
}
export function THead({ children }: { children: ReactNode }) {
  return <thead className="border-b border-slate-200 bg-slate-50/80 text-left text-xs uppercase tracking-wide text-slate-500">{children}</thead>;
}
export function TR({ children, onClick }: { children: ReactNode; onClick?: () => void }) {
  return (
    <tr onClick={onClick}
      className={`border-b border-slate-100 transition-colors last:border-0 ${onClick ? 'cursor-pointer hover:bg-slate-50' : ''}`}>
      {children}
    </tr>
  );
}
export function TH({ children }: { children: ReactNode }) { return <th className="px-4 py-2.5 font-medium">{children}</th>; }
export function TD({ children, colSpan }: { children: ReactNode; colSpan?: number }) {
  return <td colSpan={colSpan} className="px-4 py-3">{children}</td>;
}
```

Note: `TD` gains an optional `colSpan` prop — list pages use it to host `EmptyState` across all columns.

- [ ] **Step 2: Replace `client/src/components/ui/Modal.tsx`** (backdrop blur, rounded-2xl, X close button; behavior unchanged)

```tsx
import { ReactNode, useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

interface ModalProps { open: boolean; onClose: () => void; title?: string; children: ReactNode; }

export function Modal({ open, onClose, title, children }: ModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    if (open) document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus();
    return () => previouslyFocused?.focus();
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]" onClick={onClose}>
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        className="w-full max-w-lg rounded-2xl bg-white shadow-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
          {title && <div id={titleId} className="text-lg font-semibold text-slate-900">{title}</div>}
          <button onClick={onClose} aria-label="Close" className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Replace `client/src/components/ui/Drawer.tsx`** (same treatment)

```tsx
import { ReactNode, useEffect, useId } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/cn';

interface DrawerProps { open: boolean; onClose: () => void; title?: string; children: ReactNode; width?: string; }

export function Drawer({ open, onClose, title, children, width = 'max-w-xl' }: DrawerProps) {
  const titleId = useId();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    if (open) document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  return (
    <div className={cn('fixed inset-0 z-50', open ? '' : 'pointer-events-none')}>
      <div
        className={cn('absolute inset-0 bg-slate-900/50 backdrop-blur-[2px] transition-opacity duration-200', open ? 'opacity-100' : 'opacity-0')}
        onClick={onClose}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        className={cn(
          'absolute right-0 top-0 h-full w-full bg-white shadow-pop transition-transform duration-200 ease-out',
          width,
          open ? 'translate-x-0' : 'translate-x-full',
        )}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
          <h2 id={titleId} className="text-lg font-semibold text-slate-900">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="h-[calc(100%-3.5rem)] overflow-y-auto p-5">{children}</div>
      </aside>
    </div>
  );
}
```

- [ ] **Step 4: Replace `client/src/components/ui/Avatar.tsx`** (deterministic color from name)

```tsx
import { cn } from '@/lib/cn';

const palette = [
  'bg-brand-100 text-brand-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-700',
  'bg-sky-100 text-sky-700',
  'bg-rose-100 text-rose-700',
  'bg-violet-100 text-violet-700',
];

function initials(name: string) {
  return name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase();
}
function colorFor(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return palette[h % palette.length];
}

export function Avatar({ name, src, size = 32 }: { name: string; src?: string | null; size?: number }) {
  if (src) return <img src={src} alt={name} className="rounded-full object-cover" style={{ width: size, height: size }} />;
  return (
    <span className={cn('inline-flex items-center justify-center rounded-full font-medium', colorFor(name))}
      style={{ width: size, height: size, fontSize: size * 0.4 }}>
      {initials(name)}
    </span>
  );
}
```

- [ ] **Step 5: Replace `client/src/components/ui/Toast.tsx`** (white surface, per-type icon, slide-in)

```tsx
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { useToastStore } from '@/store/toastStore';
import { cn } from '@/lib/cn';

const icons = {
  info: <Info className="h-4 w-4 text-sky-500" />,
  success: <CheckCircle2 className="h-4 w-4 text-emerald-500" />,
  error: <AlertCircle className="h-4 w-4 text-red-500" />,
} as const;

export function ToastViewport() {
  const { toasts, dismiss } = useToastStore();
  return (
    <div role="status" aria-live="polite" className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2">
      {toasts.map((t) => (
        <div key={t.id} onClick={() => dismiss(t.id)}
          className={cn('flex animate-toast-in cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-pop')}>
          {icons[t.tone]}
          {t.message}
        </div>
      ))}
    </div>
  );
}
```

- [ ] **Step 6: Replace `client/src/components/ui/ErrorState.tsx`** (icon + optional retry)

```tsx
import { AlertTriangle } from 'lucide-react';
import { Button } from './Button';

export function ErrorState({ message = 'Something went wrong. Please try again.', onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
      <span className="flex items-center gap-2">
        <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
        {message}
      </span>
      {onRetry && <Button size="sm" variant="secondary" onClick={onRetry}>Retry</Button>}
    </div>
  );
}
```

- [ ] **Step 7: Run all tests + typecheck**

Run: `npx tsc -b && npm run test`
Expected: PASS (Modal test asserts role/name only — both preserved).

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat(client): polished Table/Modal/Drawer/Avatar/Toast/ErrorState surfaces"
```

---

### Task 6: `useOpenFromQuery` hook + app shell (DashboardLayout)

**Files:**
- Create: `client/src/hooks/useOpenFromQuery.ts`
- Modify: `client/src/layouts/DashboardLayout.tsx`

- [ ] **Step 1: Create `client/src/hooks/useOpenFromQuery.ts`**

Opens a create-drawer when the page is visited with `?new=1` (set by the header quick-create menu), then strips the param.

```ts
import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';

export function useOpenFromQuery(param: string, open: () => void) {
  const [params, setParams] = useSearchParams();
  const openRef = useRef(open);
  openRef.current = open;

  useEffect(() => {
    if (params.get(param) === '1') {
      openRef.current();
      const next = new URLSearchParams(params);
      next.delete(param);
      setParams(next, { replace: true });
    }
  }, [param, params, setParams]);
}
```

- [ ] **Step 2: Replace `client/src/layouts/DashboardLayout.tsx`**

```tsx
import { FormEvent, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, Building2, Kanban, CheckSquare, BarChart3, Settings,
  Search, Plus, ChevronDown, LogOut, PanelLeftClose, PanelLeftOpen,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { useLogout } from '@/features/auth/hooks';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Menu, MenuItem } from '@/components/ui/Menu';
import { cn } from '@/lib/cn';
import type { Role } from '@/types';

const nav: { to: string; label: string; icon: LucideIcon; end?: boolean; roles?: Role[] }[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/contacts', label: 'Contacts', icon: Users },
  { to: '/companies', label: 'Companies', icon: Building2 },
  { to: '/deals', label: 'Deals', icon: Kanban },
  { to: '/tasks', label: 'Tasks', icon: CheckSquare },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/admin', label: 'Admin', icon: Settings, roles: ['ADMIN'] },
];

const quickCreate = [
  { label: 'New contact', icon: Users, to: '/contacts?new=1' },
  { label: 'New company', icon: Building2, to: '/companies?new=1' },
  { label: 'New deal', icon: Kanban, to: '/deals?new=1' },
  { label: 'New task', icon: CheckSquare, to: '/tasks?new=1' },
];

export function DashboardLayout() {
  const { user } = useAuthStore();
  const { sidebarCollapsed, toggleSidebar } = useUiStore();
  const logout = useLogout();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');

  const onLogout = async () => { await logout.mutateAsync(); navigate('/login'); };
  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = search.trim();
    if (q) navigate(`/contacts?q=${encodeURIComponent(q)}`);
  };

  return (
    <div className="flex min-h-screen">
      <aside className={cn('flex flex-col border-r border-slate-200 bg-white transition-all', sidebarCollapsed ? 'w-16' : 'w-60')}>
        <div className={cn('flex h-14 items-center gap-2.5 px-4', sidebarCollapsed && 'justify-center px-0')}>
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 text-sm font-bold text-white">N</span>
          {!sidebarCollapsed && <span className="text-lg font-bold tracking-tight text-slate-900">NovaCRM</span>}
        </div>
        <nav className="flex-1 space-y-1 px-2 pt-2">
          {nav.filter((n) => !n.roles || (user && n.roles.includes(user.role))).map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} title={sidebarCollapsed ? n.label : undefined}
              className={({ isActive }) => cn(
                'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                sidebarCollapsed && 'justify-center px-0',
                isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
              )}>
              <n.icon className="h-[18px] w-[18px] shrink-0" aria-hidden />
              {!sidebarCollapsed && n.label}
            </NavLink>
          ))}
        </nav>
        <button onClick={toggleSidebar} aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className={cn('m-2 flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-500 transition-colors hover:bg-slate-100', sidebarCollapsed && 'justify-center px-0')}>
          {sidebarCollapsed ? <PanelLeftOpen className="h-[18px] w-[18px]" /> : <><PanelLeftClose className="h-[18px] w-[18px]" /> Collapse</>}
        </button>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between gap-4 border-b border-slate-200 bg-white px-6">
          <form onSubmit={onSearch} className="relative w-full max-w-xs">
            <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search contacts…"
              aria-label="Search"
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm transition-colors placeholder:text-slate-400 focus:border-brand-500 focus:bg-white" />
          </form>

          <div className="flex items-center gap-2">
            <Menu label="Quick create" triggerClassName="h-9 bg-brand-600 px-3 text-sm font-medium text-white shadow-sm hover:bg-brand-700"
              trigger={() => <><Plus className="h-4 w-4" /> New <ChevronDown className="h-3.5 w-3.5 opacity-70" /></>}>
              {quickCreate.map((item) => (
                <MenuItem key={item.to} icon={<item.icon />} onSelect={() => navigate(item.to)}>{item.label}</MenuItem>
              ))}
            </Menu>

            <Menu label="User menu" triggerClassName="p-1.5"
              trigger={() => (
                <>
                  <Avatar name={user?.fullName ?? '?'} src={user?.avatarUrl} size={28} />
                  <span className="hidden text-sm font-medium sm:block">{user?.fullName}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                </>
              )}>
              <div className="border-b border-slate-100 px-3 py-2.5">
                <div className="text-sm font-medium text-slate-900">{user?.fullName}</div>
                <div className="text-xs text-slate-500">{user?.email}</div>
                <div className="mt-1.5"><Badge tone="indigo">{user?.role}</Badge></div>
              </div>
              <MenuItem icon={<LogOut />} onSelect={onLogout}>Logout</MenuItem>
            </Menu>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-6"><Outlet /></main>
      </div>
    </div>
  );
}
```

Note: `user?.email` requires the auth user type to expose `email` — it does (see `src/types` User). If TypeScript complains, check the `AuthStore` user type and use the field it exposes.

- [ ] **Step 3: Verify**

Run: `npx tsc -b && npm run test`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat(client): app shell — icon sidebar, header search, quick-create and user menus"
```

---

### Task 7: ContactList + CompanyList restyle

**Files:**
- Modify: `client/src/features/contacts/ContactList.tsx`
- Modify: `client/src/features/companies/CompanyList.tsx`

- [ ] **Step 1: Replace `client/src/features/contacts/ContactList.tsx`**

```tsx
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, Search, Users } from 'lucide-react';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useOpenFromQuery } from '@/hooks/useOpenFromQuery';
import { useContacts, useCreateContact } from './hooks';
import { Table, THead, TR, TH, TD } from '@/components/ui/Table';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Drawer } from '@/components/ui/Drawer';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { ContactForm } from './ContactForm';
import { useToastStore } from '@/store/toastStore';
import type { ContactStatus } from '@/types';

const statusTone: Record<ContactStatus, 'gray' | 'blue' | 'green' | 'amber'> = {
  LEAD: 'amber', ACTIVE: 'blue', CUSTOMER: 'green', INACTIVE: 'gray',
};

export function ContactList() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [q, setQ] = useState(searchParams.get('q') ?? '');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [drawer, setDrawer] = useState(false);
  const debouncedQ = useDebouncedValue(q, 300);
  const push = useToastStore((s) => s.push);
  useOpenFromQuery('new', () => setDrawer(true));

  const { data, isLoading, isError, refetch } = useContacts({ q: debouncedQ || undefined, status: status || undefined, page, pageSize: 20 });
  const create = useCreateContact();

  const filtering = Boolean(debouncedQ || status);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Contacts"
        description="People you sell to, with their status and owner."
        actions={<Button icon={<Plus />} onClick={() => setDrawer(true)}>New contact</Button>}
      />

      <div className="flex flex-wrap gap-3">
        <div className="w-72">
          <Input id="contact-search" aria-label="Search contacts" icon={<Search />} value={q}
            onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search name, email, company…" />
        </div>
        <div className="w-44">
          <Select aria-label="Filter by status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <option value="">All statuses</option>
            {['LEAD', 'ACTIVE', 'INACTIVE', 'CUSTOMER'].map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
        </div>
      </div>

      {isLoading ? <TableSkeleton /> : isError ? <ErrorState onRetry={() => refetch()} /> : (
        <>
          <Table>
            <THead><TR><TH>Name</TH><TH>Email</TH><TH>Company</TH><TH>Status</TH><TH>Owner</TH></TR></THead>
            <tbody>
              {data?.data.map((c) => (
                <TR key={c.id} onClick={() => navigate(`/contacts/${c.id}`)}>
                  <TD><span className="font-medium text-slate-900">{c.firstName} {c.lastName}</span></TD>
                  <TD>{c.email ?? '—'}</TD>
                  <TD>{c.company?.name ?? '—'}</TD>
                  <TD><Badge tone={statusTone[c.status]}>{c.status}</Badge></TD>
                  <TD>{c.owner?.fullName ?? '—'}</TD>
                </TR>
              ))}
              {data?.data.length === 0 && (
                <tr>
                  <TD colSpan={5}>
                    {filtering ? (
                      <EmptyState icon={Search} title="No matching contacts"
                        description="Try a different search or clear the status filter." />
                    ) : (
                      <EmptyState icon={Users} title="No contacts yet"
                        description="Contacts are the people you sell to. Create your first one to get started."
                        action={<Button icon={<Plus />} onClick={() => setDrawer(true)}>New contact</Button>} />
                    )}
                  </TD>
                </tr>
              )}
            </tbody>
          </Table>
          {data && <Pagination page={page} pageSize={data.meta.pageSize} total={data.meta.total} onPageChange={setPage} label="contacts" />}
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

- [ ] **Step 2: Replace `client/src/features/companies/CompanyList.tsx`**

```tsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Building2 } from 'lucide-react';
import { useCompanies, useCreateCompany } from './hooks';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useOpenFromQuery } from '@/hooks/useOpenFromQuery';
import { Table, THead, TR, TH, TD } from '@/components/ui/Table';
import { Button } from '@/components/ui/Button';
import { Drawer } from '@/components/ui/Drawer';
import { Input } from '@/components/ui/Input';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { CompanyForm } from './CompanyForm';
import { useToastStore } from '@/store/toastStore';

export function CompanyList() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [drawer, setDrawer] = useState(false);
  const debouncedQ = useDebouncedValue(q, 300);
  const push = useToastStore((s) => s.push);
  useOpenFromQuery('new', () => setDrawer(true));
  const { data, isLoading, isError, refetch } = useCompanies({ q: debouncedQ || undefined, page, pageSize: 20 });
  const create = useCreateCompany();

  return (
    <div className="space-y-4">
      <PageHeader
        title="Companies"
        description="Organizations your contacts and deals belong to."
        actions={<Button icon={<Plus />} onClick={() => setDrawer(true)}>New company</Button>}
      />

      <div className="w-72">
        <Input id="company-search" aria-label="Search companies" icon={<Search />} value={q}
          onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search companies…" />
      </div>

      {isLoading ? <TableSkeleton /> : isError ? <ErrorState onRetry={() => refetch()} /> : (
        <>
          <Table>
            <THead><TR><TH>Name</TH><TH>Industry</TH><TH>Contacts</TH><TH>Deals</TH><TH>Owner</TH></TR></THead>
            <tbody>
              {data?.data.map((c) => (
                <TR key={c.id} onClick={() => navigate(`/companies/${c.id}`)}>
                  <TD><span className="font-medium text-slate-900">{c.name}</span></TD>
                  <TD>{c.industry ?? '—'}</TD>
                  <TD>{c._count?.contacts ?? 0}</TD>
                  <TD>{c._count?.deals ?? 0}</TD>
                  <TD>{c.owner?.fullName ?? '—'}</TD>
                </TR>
              ))}
              {data?.data.length === 0 && (
                <tr>
                  <TD colSpan={5}>
                    {debouncedQ ? (
                      <EmptyState icon={Search} title="No matching companies" description="Try a different search." />
                    ) : (
                      <EmptyState icon={Building2} title="No companies yet"
                        description="Companies group your contacts and deals. Create your first one."
                        action={<Button icon={<Plus />} onClick={() => setDrawer(true)}>New company</Button>} />
                    )}
                  </TD>
                </tr>
              )}
            </tbody>
          </Table>
          {data && <Pagination page={page} pageSize={data.meta.pageSize} total={data.meta.total} onPageChange={setPage} label="companies" />}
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

- [ ] **Step 3: Verify**

Run: `npx tsc -b && npm run test`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat(client): contacts and companies lists — empty states, skeletons, smart pagination"
```

---

### Task 8: TaskList restyle (+ TaskCalendar polish)

**Files:**
- Modify: `client/src/features/tasks/TaskList.tsx`
- Modify: `client/src/features/tasks/TaskCalendar.tsx` (two class strings only)

- [ ] **Step 1: Replace `client/src/features/tasks/TaskList.tsx`**

```tsx
import { useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { Plus, CheckSquare, List, Calendar } from 'lucide-react';
import { useTasks, useCreateTask, useUpdateTask } from './hooks';
import { useOpenFromQuery } from '@/hooks/useOpenFromQuery';
import { Table, THead, TR, TH, TD } from '@/components/ui/Table';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Drawer } from '@/components/ui/Drawer';
import { Select } from '@/components/ui/Select';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { TaskForm } from './TaskForm';
import { TaskCalendar } from './TaskCalendar';
import { useToastStore } from '@/store/toastStore';
import { cn } from '@/lib/cn';
import type { TaskPriority, TaskStatus } from '@/types';

const priorityTone: Record<TaskPriority, 'gray' | 'amber' | 'red'> = { LOW: 'gray', MEDIUM: 'amber', HIGH: 'red' };
const STATUSES: TaskStatus[] = ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];

export function TaskList() {
  const [mine, setMine] = useState(true);
  const [status, setStatus] = useState('');
  const [drawer, setDrawer] = useState(false);
  const [view, setView] = useState<'list' | 'calendar'>('list');
  const push = useToastStore((s) => s.push);
  useOpenFromQuery('new', () => setDrawer(true));
  const { data, isLoading, isError, refetch } = useTasks({ mine, status: status || undefined, page: 1, pageSize: 50 });
  const create = useCreateTask();
  const update = useUpdateTask();

  return (
    <div className="space-y-4">
      <PageHeader
        title="Tasks"
        description="Follow-ups and to-dos across your pipeline."
        actions={<Button icon={<Plus />} onClick={() => setDrawer(true)}>New task</Button>}
      />

      <div className="flex flex-wrap items-center gap-3 text-sm">
        <label className="flex h-9 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 shadow-sm">
          <input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-slate-300 text-brand-600" />
          My tasks
        </label>
        <div className="w-44">
          <Select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
        </div>
        <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5 shadow-sm">
          {(['list', 'calendar'] as const).map((v) => (
            <button key={v} onClick={() => setView(v)}
              className={cn('inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium capitalize transition-colors',
                view === v ? 'bg-brand-50 text-brand-700' : 'text-slate-500 hover:text-slate-700')}>
              {v === 'list' ? <List className="h-4 w-4" /> : <Calendar className="h-4 w-4" />}
              {v}
            </button>
          ))}
        </div>
      </div>

      {view === 'calendar' ? <TaskCalendar /> : isLoading ? <TableSkeleton /> : isError ? <ErrorState onRetry={() => refetch()} /> : (
        <Table>
          <THead><TR><TH>Title</TH><TH>Priority</TH><TH>Due</TH><TH>Assignee</TH><TH>Status</TH></TR></THead>
          <tbody>
            {data?.data.map((t) => (
              <TR key={t.id}>
                <TD><span className="font-medium text-slate-900">{t.title}</span></TD>
                <TD><Badge tone={priorityTone[t.priority]}>{t.priority}</Badge></TD>
                <TD>{t.dueDate ? formatDistanceToNow(new Date(t.dueDate), { addSuffix: true }) : '—'}</TD>
                <TD>{t.assignedTo?.fullName ?? '—'}</TD>
                <TD>
                  <div className="w-40">
                    <Select aria-label={`Status for ${t.title}`} value={t.status} className="h-8 text-xs"
                      onChange={(e) => update.mutate({ id: t.id, input: { status: e.target.value } })}>
                      {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </Select>
                  </div>
                </TD>
              </TR>
            ))}
            {data?.data.length === 0 && (
              <tr>
                <TD colSpan={5}>
                  <EmptyState icon={CheckSquare} title="No tasks"
                    description={mine ? 'You have no tasks matching these filters.' : 'No tasks match these filters.'}
                    action={<Button icon={<Plus />} onClick={() => setDrawer(true)}>New task</Button>} />
                </TD>
              </tr>
            )}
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

- [ ] **Step 2: Polish `client/src/features/tasks/TaskCalendar.tsx`** (two exact replacements)

Replace:
`className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border bg-slate-200 text-sm"`
with:
`className="grid grid-cols-7 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 text-sm shadow-card"`

Replace:
`<h2 className="text-lg font-semibold">{format(cursor, 'MMMM yyyy')}</h2>`
with:
`<h2 className="text-lg font-semibold text-slate-900">{format(cursor, 'MMMM yyyy')}</h2>`

- [ ] **Step 3: Verify, then commit**

Run: `npx tsc -b && npm run test` — expect PASS.

```bash
git add -A
git commit -m "feat(client): tasks page — segmented view toggle, empty state, styled controls"
```

---

### Task 9: Deals kanban — PipelineView + DealCard

**Files:**
- Modify: `client/src/features/deals/PipelineView.tsx`
- Modify: `client/src/features/deals/DealCard.tsx`

- [ ] **Step 1: Replace `client/src/features/deals/PipelineView.tsx`**

```tsx
import { useState } from 'react';
import { DragDropContext, Droppable, DropResult } from '@hello-pangea/dnd';
import { Plus, Kanban } from 'lucide-react';
import { useStages } from '@/features/stages/hooks';
import { useDeals, useMoveStage, useCreateDeal, BOARD_DEAL_FILTERS } from './hooks';
import { useOpenFromQuery } from '@/hooks/useOpenFromQuery';
import { DealCard } from './DealCard';
import { DealForm } from './DealForm';
import { DealDetail } from './DealDetail';
import { Drawer } from '@/components/ui/Drawer';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { useToastStore } from '@/store/toastStore';
import { cn } from '@/lib/cn';

export function PipelineView() {
  const { data: stages, isLoading: stagesLoading, isError: stagesError } = useStages();
  const { data: deals, isLoading: dealsLoading, isError: dealsError, refetch } = useDeals(BOARD_DEAL_FILTERS);
  const move = useMoveStage();
  const create = useCreateDeal();
  const push = useToastStore((s) => s.push);
  const [createFor, setCreateFor] = useState<string | null>(null);
  const [openDeal, setOpenDeal] = useState<string | null>(null);
  useOpenFromQuery('new', () => setCreateFor(stages?.[0]?.id ?? null));

  if (stagesLoading || dealsLoading) {
    return (
      <div className="space-y-4">
        <PageHeader title="Pipeline" description="Drag deals between stages as they progress." />
        <div className="flex gap-4">{Array.from({ length: 4 }, (_, i) => <CardSkeleton key={i} className="w-72" />)}</div>
      </div>
    );
  }
  if (stagesError || dealsError) return <ErrorState onRetry={() => refetch()} />;

  const onDragEnd = (result: DropResult) => {
    const { destination, draggableId } = result;
    if (!destination) return;
    move.mutate({ id: draggableId, stageId: destination.droppableId });
  };

  const dealsByStage = (stageId: string) => deals?.data.filter((d) => d.pipelineStageId === stageId) ?? [];
  const stageValue = (stageId: string) =>
    dealsByStage(stageId).reduce((sum, d) => sum + Number(d.value), 0);
  const boardEmpty = (deals?.data.length ?? 0) === 0;

  return (
    <div className="space-y-4">
      <PageHeader title="Pipeline" description="Drag deals between stages as they progress."
        actions={<Button icon={<Plus />} onClick={() => setCreateFor(stages?.[0]?.id ?? null)}>New deal</Button>} />

      {boardEmpty && (
        <div className="rounded-xl border border-slate-200 bg-white shadow-card">
          <EmptyState icon={Kanban} title="No deals yet"
            description="Deals move through your pipeline from lead to won. Create your first one."
            action={<Button icon={<Plus />} onClick={() => setCreateFor(stages?.[0]?.id ?? null)}>New deal</Button>} />
        </div>
      )}

      <DragDropContext onDragEnd={onDragEnd}>
        <div className="flex gap-4 overflow-x-auto pb-4">
          {stages?.map((stage) => {
            const stageDeals = dealsByStage(stage.id);
            return (
              <Droppable droppableId={stage.id} key={stage.id}>
                {(provided, snapshot) => (
                  <div ref={provided.innerRef} {...provided.droppableProps}
                    className={cn('flex w-72 flex-shrink-0 flex-col rounded-xl bg-slate-100/80 p-3 transition-colors',
                      snapshot.isDraggingOver && 'bg-brand-50 ring-2 ring-inset ring-brand-200')}>
                    <div className="mb-3 flex items-center justify-between">
                      <span className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: stage.color ?? '#94a3b8' }} />
                        {stage.name}
                        <span className="rounded-full bg-white px-1.5 py-0.5 text-xs font-medium text-slate-500 shadow-sm">{stageDeals.length}</span>
                      </span>
                      <button onClick={() => setCreateFor(stage.id)} aria-label={`New deal in ${stage.name}`}
                        className="rounded-md p-1 text-slate-400 transition-colors hover:bg-white hover:text-brand-600">
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="mb-2 text-xs font-medium text-slate-400">
                      ${stageValue(stage.id).toLocaleString(undefined, { maximumFractionDigits: 0 })} total
                    </div>
                    {stageDeals.map((deal, i) => (
                      <DealCard key={deal.id} deal={deal} index={i} onClick={() => setOpenDeal(deal.id)} />
                    ))}
                    {provided.placeholder}
                    {stageDeals.length === 0 && !snapshot.isDraggingOver && (
                      <div className="rounded-lg border border-dashed border-slate-300 px-3 py-6 text-center text-xs text-slate-400">
                        Drop deals here
                      </div>
                    )}
                  </div>
                )}
              </Droppable>
            );
          })}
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

- [ ] **Step 2: Replace `client/src/features/deals/DealCard.tsx`**

```tsx
import { Draggable } from '@hello-pangea/dnd';
import { Avatar } from '@/components/ui/Avatar';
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
          className={`mb-2 cursor-pointer rounded-lg border border-slate-200 bg-white p-3 shadow-card transition hover:border-brand-300 ${snapshot.isDragging ? 'rotate-1 shadow-pop ring-2 ring-brand-300' : ''}`}
        >
          <div className="text-sm font-medium text-slate-900">{deal.title}</div>
          <div className="mt-1.5 flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-700">{deal.currency} {Number(deal.value).toLocaleString()}</span>
            <span className="text-slate-400">{deal.probability}%</span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <span className="truncate text-xs text-slate-400">{deal.company?.name ?? ''}</span>
            {deal.owner?.fullName && <Avatar name={deal.owner.fullName} size={20} />}
          </div>
        </div>
      )}
    </Draggable>
  );
}
```

- [ ] **Step 3: Verify, then commit**

Run: `npx tsc -b && npm run test` — expect PASS.

```bash
git add -A
git commit -m "feat(client): kanban — column counts/totals, drop hints, richer deal cards, board empty state"
```

---

### Task 10: Dashboard — KPI cards, chart empty state, GSAP entrance

**Files:**
- Modify: `client/src/features/reports/DashboardPage.tsx`

- [ ] **Step 1: Replace `client/src/features/reports/DashboardPage.tsx`**

```tsx
import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { TrendingUp, Scale, Trophy, XCircle, Plus, BarChart3 } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import gsap from 'gsap';
import { useSalesSummary, useActivityReport } from './hooks';
import { StageBarChart } from './charts/StageBarChart';
import { ActivityLineChart } from './charts/ActivityLineChart';
import { FunnelChart } from './charts/FunnelChart';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { Button } from '@/components/ui/Button';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { Spinner } from '@/components/ui/Spinner';
import { ErrorState } from '@/components/ui/ErrorState';

function KpiCard({ icon: Icon, label, value, prefix = '' }: { icon: LucideIcon; label: string; value: number; prefix?: string }) {
  return (
    <div data-animate="card" className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
      <div className="flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
          <Icon className="h-4 w-4" aria-hidden />
        </span>
        <span className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</span>
      </div>
      <div className="mt-3 text-2xl font-semibold tabular-nums text-slate-900" data-countup={value} data-prefix={prefix}>
        {prefix}{value.toLocaleString(undefined, { maximumFractionDigits: 0 })}
      </div>
    </div>
  );
}

export function DashboardPage() {
  const { data: summary, isLoading, isError, refetch } = useSalesSummary();
  const { data: activity } = useActivityReport(30);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!summary) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = gsap.context(() => {
      gsap.from('[data-animate="card"]', { y: 16, opacity: 0, duration: 0.45, stagger: 0.06, ease: 'power2.out', clearProps: 'all' });
      gsap.utils.toArray<HTMLElement>('[data-countup]').forEach((el) => {
        const target = Number(el.dataset.countup ?? '0');
        const prefix = el.dataset.prefix ?? '';
        const obj = { v: 0 };
        gsap.to(obj, {
          v: target, duration: 0.8, ease: 'power2.out',
          onUpdate: () => { el.textContent = prefix + Math.round(obj.v).toLocaleString(); },
        });
      });
    }, rootRef);
    return () => ctx.revert();
  }, [summary]);

  if (isLoading || !summary) {
    if (isError) return <ErrorState onRetry={() => refetch()} />;
    return (
      <div className="space-y-6">
        <PageHeader title="Dashboard" description="Overview of your pipeline and team activity." />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => <CardSkeleton key={i} />)}
        </div>
      </div>
    );
  }

  const hasDeals = summary.byStage.some((s) => s.count > 0) || summary.dealsWon > 0 || summary.dealsLost > 0;

  return (
    <div ref={rootRef} className="space-y-6">
      <PageHeader title="Dashboard" description="Overview of your pipeline and team activity." />

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <KpiCard icon={TrendingUp} label="Pipeline value" value={summary.totalPipelineValue} prefix="$" />
        <KpiCard icon={Scale} label="Weighted forecast" value={summary.weightedForecast} prefix="$" />
        <KpiCard icon={Trophy} label="Deals won" value={summary.dealsWon} />
        <KpiCard icon={XCircle} label="Deals lost" value={summary.dealsLost} />
      </div>

      {!hasDeals ? (
        <div data-animate="card" className="rounded-xl border border-slate-200 bg-white shadow-card">
          <EmptyState icon={BarChart3} title="No pipeline data yet"
            description="Once you create deals, pipeline value, conversion and activity charts will appear here."
            action={<Link to="/deals?new=1"><Button icon={<Plus />}>Create your first deal</Button></Link>} />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div data-animate="card" className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
            <h2 className="mb-3 font-semibold text-slate-900">Pipeline value by stage</h2>
            <StageBarChart byStage={summary.byStage} />
          </div>
          <div data-animate="card" className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
            <h2 className="mb-3 font-semibold text-slate-900">Conversion funnel</h2>
            <FunnelChart byStage={summary.byStage} />
          </div>
          <div data-animate="card" className="rounded-xl border border-slate-200 bg-white p-5 shadow-card lg:col-span-2">
            <h2 className="mb-3 font-semibold text-slate-900">Activity (last 30 days)</h2>
            {activity ? <ActivityLineChart timeline={activity.timeline} /> : <Spinner />}
          </div>
        </div>
      )}
    </div>
  );
}
```

Note: `summary.byStage` items must expose a `count` field — verify against `useSalesSummary`'s return type in `client/src/features/reports/` (the FunnelChart already consumes counts per stage). If the field is named differently (e.g. `deals`), adapt the `hasDeals` line only.

- [ ] **Step 2: Verify, then commit**

Run: `npx tsc -b && npm run test` — expect PASS.

```bash
git add -A
git commit -m "feat(client): dashboard — KPI cards with icons, GSAP entrance + count-up, chart empty state"
```

---

### Task 11: Auth — lazy three.js background + LoginPage restyle

**Files:**
- Create: `client/src/features/auth/AuthBackground.tsx`
- Modify: `client/src/features/auth/LoginPage.tsx`

- [ ] **Step 1: Create `client/src/features/auth/AuthBackground.tsx`**

Lazy-loads `three` via dynamic import (code-split chunk). Static gradient fallback when reduced motion is preferred or WebGL fails. Pauses on hidden tab.

```tsx
import { useEffect, useRef, useState } from 'react';

export function AuthBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);
  const reduced =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    if (reduced) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;
    let cleanup: (() => void) | undefined;

    (async () => {
      try {
        const THREE = await import('three');
        if (disposed) return;
        const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
        camera.position.z = 6;

        const COUNT = 600;
        const positions = new Float32Array(COUNT * 3);
        for (let i = 0; i < COUNT * 3; i++) positions[i] = (Math.random() - 0.5) * 12;
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        const material = new THREE.PointsMaterial({ color: 0x6366f1, size: 0.035, transparent: true, opacity: 0.55 });
        const points = new THREE.Points(geometry, material);
        scene.add(points);

        const resize = () => {
          const parent = canvas.parentElement;
          if (!parent) return;
          renderer.setSize(parent.clientWidth, parent.clientHeight, false);
          renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
          camera.aspect = parent.clientWidth / parent.clientHeight;
          camera.updateProjectionMatrix();
        };
        resize();
        window.addEventListener('resize', resize);

        let raf = 0;
        const tick = () => {
          points.rotation.y += 0.0008;
          points.rotation.x += 0.0003;
          renderer.render(scene, camera);
          raf = requestAnimationFrame(tick);
        };
        const onVisibility = () => {
          cancelAnimationFrame(raf);
          if (!document.hidden) raf = requestAnimationFrame(tick);
        };
        document.addEventListener('visibilitychange', onVisibility);
        raf = requestAnimationFrame(tick);

        cleanup = () => {
          cancelAnimationFrame(raf);
          window.removeEventListener('resize', resize);
          document.removeEventListener('visibilitychange', onVisibility);
          geometry.dispose();
          material.dispose();
          renderer.dispose();
        };
      } catch {
        if (!disposed) setFailed(true);
      }
    })();

    return () => { disposed = true; cleanup?.(); };
  }, [reduced]);

  return (
    <div aria-hidden className="absolute inset-0 bg-gradient-to-br from-brand-50 via-slate-50 to-brand-100">
      {!reduced && !failed && <canvas ref={canvasRef} className="h-full w-full" />}
    </div>
  );
}
```

- [ ] **Step 2: Replace `client/src/features/auth/LoginPage.tsx`**

```tsx
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';
import { useLogin } from './hooks';
import { AuthBackground } from './AuthBackground';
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
    <div className="relative flex min-h-screen items-center justify-center p-4">
      <AuthBackground />
      <form onSubmit={onSubmit} className="relative w-full max-w-sm space-y-5 rounded-2xl border border-slate-200/60 bg-white/90 p-8 shadow-pop backdrop-blur">
        <div className="flex flex-col items-center gap-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-lg font-bold text-white">N</span>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Sign in to NovaCRM</h1>
          <p className="text-sm text-slate-500">Your pipeline is waiting.</p>
        </div>
        <Input id="email" label="Email" type="email" {...register('email')} error={errors.email?.message} />
        <Input id="password" label="Password" type="password" {...register('password')} error={errors.password?.message} />
        {login.isError && <p className="text-sm text-red-600">Invalid email or password.</p>}
        <Button type="submit" className="w-full" loading={login.isPending}>Sign in</Button>
      </form>
    </div>
  );
}
```

- [ ] **Step 3: Verify the three chunk is code-split**

Run: `npm run build && ls dist/assets | grep -i three || ls -S dist/assets | head -5`
Expected: build succeeds; a separate chunk containing three (Vite names dynamic-import chunks after the module) exists and `index-*.js` does NOT balloon by ~600KB. If no separate chunk appears, confirm `AuthBackground` uses `await import('three')` (not a static import).

- [ ] **Step 4: Run tests, then commit**

Run: `npm run test` — expect PASS.

```bash
git add -A
git commit -m "feat(client): login redesign with lazy three.js particle background"
```

---

### Task 12: Detail pages + feed/comment polish

**Files:**
- Modify: `client/src/features/contacts/ContactDetail.tsx`
- Modify: `client/src/features/companies/CompanyDetail.tsx`
- Modify: `client/src/features/deals/DealDetail.tsx` (one class change)
- Modify: `client/src/components/CommentThread.tsx` (comment input)

Surface convention: every `className="rounded-lg border bg-white p-5"` becomes
`className="rounded-xl border border-slate-200 bg-white p-5 shadow-card"`.

- [ ] **Step 1: Update `ContactDetail.tsx`**

1. Apply the surface convention to all five card `div`s.
2. Add imports:

```tsx
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
```

3. Wrap the page in a header: change the outer `<div className="grid grid-cols-3 gap-6">` to:

```tsx
<div className="space-y-4">
  <Link to="/contacts" className="inline-flex items-center gap-1.5 text-sm text-slate-500 transition-colors hover:text-slate-900">
    <ArrowLeft className="h-4 w-4" /> Contacts
  </Link>
  <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
    {/* existing children unchanged, but the two grid children below */}
  </div>
</div>
```

4. Change `className="col-span-2 space-y-6"` to `className="space-y-6 lg:col-span-2"` (responsive).
5. Change the loading branch from `<Spinner />` to `<CardSkeleton />` (`import { CardSkeleton } from '@/components/ui/Skeleton';`).
6. Change `<h1 className="text-xl font-semibold">` to `<h1 className="text-xl font-semibold text-slate-900">` and render the status badge next to it: replace the `<Badge tone="blue">{data.status}</Badge>` inside the `dl` Status row with `<Badge tone="indigo">{data.status}</Badge>` and ALSO add `<Badge tone="indigo">{data.status}</Badge>` beside the `h1` inside a `flex items-center gap-2` wrapper.

- [ ] **Step 2: Update `CompanyDetail.tsx`** — same pattern

1. Surface convention on all card `div`s.
2. Same back-link header, pointing to `/companies` with label `Companies`.
3. `col-span-2 space-y-6` → `space-y-6 lg:col-span-2`; outer grid → `grid grid-cols-1 gap-6 lg:grid-cols-3`.
4. Loading branch → `<CardSkeleton />`.

- [ ] **Step 3: Update `DealDetail.tsx`**

Replace:
`<h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">Tasks</h3>`
with:
`<h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-400">Tasks</h3>`
(no structural change — it lives inside the already-restyled Drawer).

- [ ] **Step 4: Update `CommentThread.tsx` input**

Replace the raw comment `<input className="flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm" ...>` class with:
`className="h-9 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm shadow-sm transition-colors placeholder:text-slate-400 focus:border-brand-500"`

- [ ] **Step 5: Verify, then commit**

Run: `npx tsc -b && npm run test` — expect PASS.

```bash
git add -A
git commit -m "feat(client): detail pages — back links, responsive grids, card surfaces"
```

---

### Task 13: Admin pages

**Files:**
- Modify: `client/src/features/admin/AdminPage.tsx`
- Modify: `client/src/features/admin/UsersAdminPage.tsx`
- Modify: `client/src/features/admin/CustomFieldsPage.tsx`
- Modify: `client/src/features/auth/RegisterPage.tsx`

- [ ] **Step 1: Update `AdminPage.tsx`**

Replace the `<h1>` + `<nav>` block with PageHeader + pill-style tabs:

```tsx
import { NavLink, Routes, Route, Navigate } from 'react-router-dom';
import { UsersAdminPage } from './UsersAdminPage';
import { CustomFieldsPage } from './CustomFieldsPage';
import { RegisterPage } from '@/features/auth/RegisterPage';
import { PageHeader } from '@/components/ui/PageHeader';
import { cn } from '@/lib/cn';

const tabs = [
  { to: '/admin/users', label: 'Users' },
  { to: '/admin/new-user', label: 'New user' },
  { to: '/admin/custom-fields', label: 'Custom fields' },
];

export function AdminPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Admin" description="Manage users, roles and custom fields." />
      <nav className="flex gap-1 border-b border-slate-200">
        {tabs.map((t) => (
          <NavLink key={t.to} to={t.to}
            className={({ isActive }) => cn(
              '-mb-px rounded-t-lg border-b-2 px-3.5 py-2 text-sm font-medium transition-colors',
              isActive ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:bg-slate-100 hover:text-slate-700',
            )}>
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

- [ ] **Step 2: Update `UsersAdminPage.tsx`**

1. Replace the raw search input with `Input` + icon:

```tsx
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/Input';
```

```tsx
<div className="w-72">
  <Input id="user-search" aria-label="Search users" icon={<Search />} value={q}
    onChange={(e) => setQ(e.target.value)} placeholder="Search users…" />
</div>
```

2. Replace the role `<select className="rounded border ...">` with the `Select` primitive (width-constrained):

```tsx
import { Select } from '@/components/ui/Select';
```

```tsx
<div className="w-36">
  <Select aria-label={`Role for ${u.fullName}`} value={u.role} className="h-8 text-xs"
    onChange={(e) => update.mutate({ id: u.id, input: { role: e.target.value as Role } })}>
    {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
  </Select>
</div>
```

3. Replace the `isLoading` `<Spinner />` with `<TableSkeleton rows={3} />` (`import { TableSkeleton } from '@/components/ui/Skeleton';`).

- [ ] **Step 3: Update `CustomFieldsPage.tsx`**

1. Surface convention: `className="rounded-lg border bg-white p-4"` → `className="rounded-xl border border-slate-200 bg-white p-4 shadow-card"`.
2. Replace the type `<select>` block (label + select) with the `Select` primitive:

```tsx
import { Select } from '@/components/ui/Select';
```

```tsx
<div className="w-36">
  <Select label="Type" value={f.type}
    onChange={(ev) => updateField(e, i, { type: ev.target.value as CustomFieldDef['type'] })}>
    {['text', 'number', 'date', 'select'].map((t) => <option key={t} value={t}>{t}</option>)}
  </Select>
</div>
```

3. Replace `isLoading` `<Spinner />` with `<TableSkeleton rows={3} />`.
4. Replace the remove button content `✕` with a lucide icon: `<Trash2 />` via the Button `icon` prop (`import { Trash2 } from 'lucide-react';` → `<Button size="sm" variant="danger" aria-label="Remove field" icon={<Trash2 />} onClick={() => removeField(e, i)} />`).

- [ ] **Step 4: Update `RegisterPage.tsx`** (the admin "New user" form)

1. Wrap the form in a card: `<form onSubmit={onSubmit} className="max-w-md space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-card">`.
2. Replace the role label+select block with the `Select` primitive:

```tsx
import { Select } from '@/components/ui/Select';
```

```tsx
<Select id="role" label="Role" {...form.register('role')}>
  <option value="SALES_REP">Sales Rep</option>
  <option value="MANAGER">Manager</option>
  <option value="ADMIN">Admin</option>
</Select>
```

- [ ] **Step 5: Verify, then commit**

Run: `npx tsc -b && npm run test` — expect PASS.

```bash
git add -A
git commit -m "feat(client): admin pages — styled tabs, Select primitives, skeleton loading"
```

---

### Task 14: Final verification (gates + visual)

**Files:** none (verification only)

- [ ] **Step 1: Full gates**

```bash
cd client
npx tsc -b && npm run test && npm run build
```

Expected: all green. Confirm in build output that `three` is a separate chunk and note the main bundle size.

- [ ] **Step 2: Visual verification against original screenshots**

Start the app (server + client per README), log in as the seeded admin, and screenshot: Login, Dashboard (empty data), Contacts (empty + with a record), Deals board, Tasks, Admin → Users. Compare against the originals in `/image`:
- Header shows search + "+ New" + user menu (not bare logout).
- Sidebar items have icons; collapse is an icon button.
- Empty tables show EmptyState with CTA, and NO pagination row.
- Dashboard with zero data shows the "Create your first deal" EmptyState instead of empty-axis charts.
- Login shows the particle background (or gradient under reduced motion).

- [ ] **Step 3: Fix anything visibly broken, re-run gates, commit**

```bash
git add -A
git commit -m "chore(client): UI redesign final polish after visual verification"
```

(Skip the commit if there were no fixes.)

---

## Self-review notes

- Spec coverage: foundation (Task 1), primitives (Tasks 2–5), shell (Task 6), lists (Tasks 7–8), kanban (Task 9), dashboard + GSAP (Task 10), auth + three.js (Task 11), detail pages (Task 12), admin (Task 13), gates + visual check (Task 14). Reports route renders DashboardPage, covered by Task 10.
- Known type-check points called out inline: `user?.email` in the user menu (Task 6), `byStage` count field (Task 10), `TD` colSpan addition (Task 5/7).
- `?new=1` consumers: contacts, companies, deals, tasks — all wired via `useOpenFromQuery` (Tasks 7–9).
