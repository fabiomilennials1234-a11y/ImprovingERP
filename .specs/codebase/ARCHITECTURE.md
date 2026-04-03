# Architecture

**Pattern:** Feature-first modular SPA with BaaS backend

## High-Level Structure

```
Browser SPA (React 19)
  ├── TanStack Router (route-level auth guards)
  ├── TanStack Query (server state + Supabase Realtime invalidation)
  ├── Zustand (ephemeral UI state)
  └── Supabase JS SDK → Supabase (Auth + Postgres + Realtime + Storage)
```

## Identified Patterns

### Feature-First Module Organization

**Location:** `src/features/`
**Purpose:** Each domain feature is self-contained
**Implementation:** Each feature folder contains its own pages, components, hooks, and types. Features import from `@/shared/` but never from other features.
**Example:** `src/features/pipelines/shared/` contains all pipeline-specific types, hooks, components, config

### Config-Driven Pipeline Architecture

**Location:** `src/features/pipelines/shared/config.ts`
**Purpose:** Single source of truth for pipeline stages, SLA rules, approvals, transitions
**Implementation:** `PIPELINE_CONFIGS` map keyed by `PipelineType`. Shared board/column/card components receive pipeline type and derive everything from config.
**Example:** `PIPELINE_CONFIGS.redator` defines all stages, SLA hours, approval roles, auto-transitions

### Query Hook Pattern

**Location:** `src/features/*/hooks.ts`
**Purpose:** Encapsulate all Supabase queries behind TanStack Query hooks
**Implementation:** Each hook wraps a Supabase query with `useQuery`/`useMutation`, handles cache invalidation, and optionally subscribes to Realtime channels.
**Example:** `useKanbanCards(pipeline)` returns cards + subscribes to Realtime inserts/updates/deletes

### Auth Guard Pattern

**Location:** `src/features/auth/require-auth.tsx`
**Purpose:** Route-level and component-level access control
**Implementation:** `<RequireAuth roles={[...]}>` wraps protected content. Redirects to `/login` if unauthenticated. Renders nothing if role mismatch.
**Example:** `<RequireAuth roles={['admin', 'redator']}>` in router

### Zustand for UI-Only State

**Location:** `src/features/auth/store.ts`
**Purpose:** Ephemeral client state (auth session, sidebar state, modal state)
**Implementation:** Minimal Zustand stores with typed interfaces. No persistence.

## Data Flow

### Authentication

1. `useAuthInit()` → `supabase.auth.onAuthStateChange()` listener
2. Auth event → fetch user profile from `users` table
3. Store session + user in Zustand
4. `RequireAuth` reads from store → redirect or render

### Kanban Pipeline

1. `useKanbanCards(pipeline)` → Supabase query with joins (project, client, assignee)
2. Realtime subscription → invalidate TanStack Query cache on changes
3. Drag card → `useMoveCard` mutation → update stage + position + stage_entered_at
4. Approval → `useCardApproval` → approve/reject → move card accordingly
5. Terminal approval → `useAutoTransition` → create card in next pipeline

## Code Organization

**Approach:** Feature-based with shared primitives

```
src/
├── app/            # Bootstrap: providers, router
├── features/       # Domain modules (auth, clients, pipelines, ...)
├── shared/         # Cross-feature: UI components, hooks, lib, types
├── layouts/        # Shell layouts (app, auth)
└── styles/         # Tailwind theme + base CSS
```

**Module boundaries:** Features never import from other features. Cross-feature communication happens through the router (navigation) or shared state (Zustand).
