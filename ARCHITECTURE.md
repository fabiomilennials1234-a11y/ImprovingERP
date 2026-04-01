# Improving — Architecture

Content Production ERP for recurring video production management.

## Tech Stack

| Layer | Choice | Rationale |
|-------|--------|-----------|
| Build | Vite 8 + SWC | Fastest HMR, no SSR overhead for SPA |
| Framework | React 19 + TypeScript strict | Mature ecosystem for complex interactive apps |
| Styling | Tailwind CSS v4 + shadcn/ui | Full design control, dark-first, zero runtime CSS |
| Routing | TanStack Router | Type-safe routes, search params with Zod validation |
| Server state | TanStack Query v5 | Cache, optimistic updates, background refetch |
| Client state | Zustand | Minimal store for UI-only state (sidebar, modals) |
| Backend | Supabase | Auth, Postgres, Realtime subscriptions, Storage, Edge Functions |
| DnD | dnd-kit | Accessible, sortable, performant Kanban boards |
| Calendar | FullCalendar | Month/week/day views, event interaction |
| Forms | React Hook Form + Zod | Type-safe validation, minimal re-renders |
| Toasts | Sonner | Beautiful defaults, dark theme |
| Icons | Lucide React | Tree-shakeable, consistent |
| Dates | date-fns | Functional, tree-shakeable, immutable |
| Package manager | pnpm | Strict dependencies, fast installs |

## Directory Structure

```
src/
├── app/                    # App bootstrap
│   ├── providers.tsx       # QueryClient, Router, Toaster
│   └── router.tsx          # Route definitions + type registration
├── features/               # Domain modules (feature-first architecture)
│   ├── auth/               # Authentication (store, hooks, login, guard)
│   ├── onboarding/         # Client onboarding gate
│   ├── pipelines/          # Kanban pipelines
│   │   ├── shared/         # Shared board/card components
│   │   ├── redator/        # Redator pipeline
│   │   ├── filmmaker/      # Filmmaker pipeline
│   │   └── editor/         # Editor pipeline
│   ├── approvals/          # Multi-level approval flows
│   ├── agenda/             # Filmmaker calendar/schedule
│   ├── client-portal/      # Client-facing read-only views
│   ├── admin/              # Admin dashboard + metrics
│   ├── warnings/           # Warning (advertência) system
│   ├── financial/          # Employee financial panel
│   └── notifications/      # In-app notification system
├── shared/                 # Cross-feature shared code
│   ├── components/ui/      # Reusable UI primitives (shadcn/ui style)
│   ├── hooks/              # Shared React hooks
│   ├── lib/                # Supabase client, cn(), constants
│   └── types/              # TypeScript types + enums
├── layouts/                # Layout shells
│   ├── app-layout.tsx      # Authenticated: sidebar + header + content
│   └── auth-layout.tsx     # Unauthenticated: centered content
└── styles/
    └── globals.css         # Tailwind v4 @theme + base styles
```

## Key Conventions

### Feature modules
Each feature is self-contained with its own components, hooks, and types. Features import from `@/shared/` but never from other features directly. Cross-feature communication happens through the router or shared state.

### Routing
All routes are defined in `src/app/router.tsx`. Each route wraps its content with `<RequireAuth roles={[...]}>` for permission enforcement. The `roles` prop is optional — omit it to require only authentication.

### Auth flow
1. `useAuthInit()` runs on app mount, listens to Supabase auth state changes
2. User profile (including role) is fetched from the `users` table
3. `RequireAuth` component redirects to `/login` if not authenticated
4. Role-based access is enforced at both route and component level

### State management
- **Server state** (DB data): TanStack Query. All Supabase queries go through query hooks.
- **Client state** (UI): Zustand. Only for ephemeral UI state like sidebar collapsed, modal open, etc.
- **Auth state**: Zustand store (`useAuthStore`), initialized from Supabase auth.

### Styling
Dark-first design system defined in `src/styles/globals.css` via Tailwind v4 `@theme`. Semantic color tokens: `background`, `surface`, `foreground`, `accent`, `success`, `warning`, `danger`. SLA-specific tokens: `sla-ok`, `sla-at-risk`, `sla-overdue`.

### Database
Schema is in `supabase/migrations/`. RLS is enabled on all tables. Every table access must go through the Supabase client (which carries the user's JWT). No direct SQL from the frontend — all queries use the Supabase JS SDK.

## Design System

**Aesthetic**: Linear/Stripe-inspired. Dark-first. Editorial typography (Inter). Warm amber-gold accent. Cinematic feel.

**Color philosophy**:
- Backgrounds: Deep charcoal, not pure black
- Surfaces: Subtle elevation through slightly lighter shades
- Accent: Warm amber-gold (evokes quality, improvement)
- Status: Green (ok), Amber (at risk), Red (overdue)

## Running Locally

```bash
# Install dependencies
pnpm install

# Copy environment variables
cp .env.example .env
# Fill in your Supabase project URL and anon key

# Start dev server
pnpm dev
# Opens at http://localhost:3000

# Run Supabase locally (requires Docker)
npx supabase start
# Apply migrations
npx supabase db push
```

## Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start Vite dev server |
| `pnpm build` | Type-check + production build |
| `pnpm preview` | Preview production build |
| `pnpm lint` | ESLint with zero warnings tolerance |
| `pnpm format` | Prettier format all source files |
| `pnpm typecheck` | TypeScript type checking |
