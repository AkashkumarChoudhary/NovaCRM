# NovaCRM UI Redesign — Design Spec

**Date:** 2026-06-10
**Status:** Approved by user (direction: modern minimal SaaS, light theme only)
**Scope:** Frontend only (`/client`). No backend or API changes.

## Problem

The current UI is functional but visually bare and weak on UX fundamentals:

- No visual identity — white boxes on near-white background, thin gray borders, brand color barely used.
- Text-only sidebar nav with no icons; awkward `« Collapse` text button.
- Dead header: only avatar + logout pushed right; no search, no quick-create.
- Bare empty states: "No contacts found." as a table row, charts drawn with empty axes, naked kanban columns. New users see a dead app with no guidance.
- Pagination chrome ("Prev / Page 1 / 1 / Next") rendered even with zero records.
- Unstyled native `<select>` elements clash with custom-styled controls.
- Weak typographic hierarchy; no shadows, transitions, or hover polish.

## Direction

Modern minimal SaaS (Linear/Attio-inspired): clean neutral surfaces, subtle shadows,
crisp typography (Inter), icons throughout, restrained indigo accents. Light theme only —
dark mode is out of scope for this iteration but the token foundation should not preclude it.

## 1. Foundation (design tokens)

- **Font:** Inter via `@fontsource-variable/inter`, applied as the default `font-sans` with
  system fallbacks. Imported once in `main.tsx` / `index.css`.
- **Tailwind theme (`tailwind.config.ts`):**
  - Keep the existing indigo `brand` scale.
  - Add a subtle card shadow token (e.g. `shadow-card`) used by all surface components.
  - Standardize: white cards on `bg-slate-50` body; `border-slate-200` default borders;
    `rounded-xl` for cards, `rounded-lg` for controls.
- **`index.css`:** body background/text/antialiasing as today, plus a global
  `focus-visible` ring convention (every interactive element shows a visible brand-colored ring).
- **New dependencies:** `lucide-react`, `@fontsource-variable/inter`, `gsap`, `three`
  (+ `@types/three`). `three` is used only on the auth pages and must be lazy-loaded
  (dynamic `import()` in a code-split chunk) so the main app bundle stays lean.

## 2. UI primitives (`client/src/components/ui/`)

### Upgraded in place (same public API unless noted)

| Component | Changes |
|---|---|
| `Button` | Optional leading icon (ReactNode), `focus-visible` ring, active/pressed state, subtle shadow on primary. |
| `Input` | Optional leading icon, unified focus ring, consistent error styling. |
| `Table` (+ `THead`/`TR`/`TH`/`TD`) | Card shadow on container, refined header row, smooth row-hover transition. |
| `Badge` | Softer tints with subtle inset ring (`ring-1 ring-inset`). |
| `Modal` / `Drawer` | Backdrop blur, enter/exit transitions, close icon button (lucide `X`). |
| `Avatar` | Deterministic background color derived from the name (hash → palette). |
| `Toast` | Per-type icon (success/error/info), slide-in animation. |
| `ErrorState` | Adds an optional retry action button. |

### New components

| Component | Purpose |
|---|---|
| `Select` | Styled wrapper around a native `<select>`: label, error, chevron icon overlay. Accessible by construction (native element); replaces all bare selects. |
| `EmptyState` | Icon + title + description + optional CTA button. Used in tables, kanban, dashboard charts. |
| `Pagination` | Shows "1–20 of 204" + chevron prev/next buttons. **Renders nothing when there is only one page.** Replaces the ad-hoc pagination in every list page. |
| `PageHeader` | Title + optional description + actions slot. Used by every page for consistent hierarchy. |
| `Skeleton` | Shimmer placeholder; preset shapes for table rows and dashboard cards. Replaces lone `<Spinner />` for page-level loading. |
| `Menu` | Minimal dropdown (trigger + items) with click-outside and Escape handling. Used for the header quick-create and user menus. |

## 3. App shell (`DashboardLayout`)

- **Sidebar:** lucide icon per nav item (Dashboard `LayoutDashboard`, Contacts `Users`,
  Companies `Building2`, Deals `Kanban`, Tasks `CheckSquare`, Reports `BarChart3`,
  Admin `Settings`). Logo mark (◆ tile) + "NovaCRM" wordmark. Active item: indigo tint +
  left accent bar. Collapsed mode shows icons only with `title` tooltips; collapse control
  becomes an icon button (`PanelLeftClose` / `PanelLeftOpen`) pinned to the sidebar footer.
- **Header:**
  - Left: search input (lucide `Search` icon) that navigates to `/contacts?q=<query>` on
    Enter — reuses existing list search; no new backend.
  - Right: **"+ New" quick-create Menu** (New contact / company / deal / task). Each item
    navigates to its section with `?new=1`; the list page reads the param once, opens its
    create drawer, and strips the param from the URL.
  - Right: **user Menu** on avatar + name: shows full name, email, role badge; Logout item
    replaces the bare logout link.

## 4. Page-by-page

- **Login / Register:** centered card with logo mark and improved spacing over an animated
  **three.js background scene** (slow-drifting particle/geometry field in brand colors,
  rendered behind the card at reduced opacity). The scene lives in a lazy-loaded
  `AuthBackground` component: dynamic `import('three')` in a code-split chunk, canvas
  pauses when the tab is hidden, and it renders a static gradient instead when
  `prefers-reduced-motion` is set or WebGL is unavailable.
- **Dashboard (`DashboardPage`):** PageHeader with description; KPI cards get a lucide icon
  in a tinted square + label + value; chart cards get proper headers; when there is no deal
  data, charts are replaced by an `EmptyState` with a "Create your first deal" CTA (links to
  `/deals?new=1`); loading uses `Skeleton` cards. **GSAP entrance animation:** staggered
  fade/rise reveal of KPI and chart cards plus a count-up on KPI values, played once per
  visit (skipped entirely under `prefers-reduced-motion`).
- **Contacts / Companies / Tasks lists:** PageHeader with action button; icon search Input;
  `Select` for filters; `EmptyState` rendered inside the table body (icon + message +
  create CTA) — distinct copy for "no records at all" vs "no results match your filters";
  `Pagination` component; loading uses skeleton rows.
- **Deals kanban (`PipelineView`, `DealCard`):** column headers show stage dot, name, count,
  and total value; tinted column backgrounds; cards show title, value, company, owner avatar
  with hover/drag affordances; board-level `EmptyState` when there are no deals at all.
- **Detail pages (Contact / Company / Deal):** consistent header — back link, title, status
  badge, action buttons; info card + activity/comments arranged in a two-column layout on
  wide screens.
- **Tasks calendar:** style pass to match (same controls, card surface).
- **Admin (Users / New user / Custom fields):** styled tab bar, tables and forms on card
  surfaces consistent with the rest; role select uses the new `Select`.

## 5. Error / loading / empty conventions

- Page-level loading → `Skeleton` (not a lone spinner). Spinner remains for inline/button loading.
- Query error → `ErrorState` with retry.
- Empty data → `EmptyState` with a relevant CTA; pagination hidden.

## 5b. Motion conventions

- **CSS transitions (default):** all hovers, drawers, modals, toasts, kanban drag
  affordances — 150–250ms, ease-out. No JS animation library on data screens.
- **GSAP (accent):** dashboard entrance stagger + KPI count-up only.
- **three.js (decoration):** auth-page background only, lazy-loaded.
- **Accessibility:** every JS-driven animation checks `prefers-reduced-motion` and
  degrades to a static render.

## 6. Testing & verification

- Update existing component tests (`Button`, `Modal`) where markup changes.
- New unit tests: `EmptyState`, `Pagination` (including the renders-nothing-on-one-page rule),
  `Select`, `Menu` (open/close, Escape, click-outside).
- Gates: `tsc` clean, full client test suite green, production build succeeds, and the
  build output confirms `three` lands in a separate lazy chunk (not the main bundle).
- Manual verification: run the app and screenshot Dashboard, Contacts, Deals, Tasks, Admin,
  and Login to compare against the original screenshots in `/image`.

## Out of scope

- Dark mode (foundation must not preclude it; no implementation now).
- Backend/global search endpoint, notifications, command palette (Cmd+K).
- New component library dependencies (Radix/shadcn) — explicitly rejected in favor of
  upgrading existing primitives.
- GSAP/three.js beyond the accents above (no route transitions, no animated lists/kanban —
  explicitly decided to keep data screens fast).
