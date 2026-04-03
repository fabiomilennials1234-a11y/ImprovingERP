# External Integrations

## Supabase

**Service:** Supabase (self-hosted or cloud)
**Purpose:** Full backend — Auth, Postgres database, Realtime subscriptions, Storage (planned), Edge Functions (planned)
**Implementation:** `src/shared/lib/supabase.ts` — singleton client
**Configuration:** Environment variables `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`
**Authentication:** Supabase Auth with email/password. JWT carried by client SDK.

### Auth

**Purpose:** User authentication
**Location:** `src/features/auth/hooks.ts`
**Method:** `supabase.auth.signInWithPassword()`, `supabase.auth.signOut()`
**Session:** Managed by Supabase SDK, synced to Zustand via `onAuthStateChange`

### Database (Postgres)

**Purpose:** All application data
**Location:** All `hooks.ts` files across features
**Method:** Supabase JS SDK query builder (`supabase.from('table').select/insert/update`)
**Schema:** `supabase/migrations/00001_initial_schema.sql`
**RLS:** Enabled on all 12 tables with role-based policies

### Realtime

**Purpose:** Live updates for kanban boards, notifications, approvals
**Location:** `src/features/pipelines/shared/hooks/use-kanban-cards.ts`
**Method:** `supabase.channel().on('postgres_changes', ...)` → invalidate TanStack Query cache
**Tables:** `kanban_cards`, `notifications`, `approvals`

### Storage

**Purpose:** File uploads (planned — for video assets, documents)
**Location:** Not implemented yet
**Status:** PLANNED

### Edge Functions

**Purpose:** Server-side logic (planned — for notification triggers, SLA cron jobs)
**Location:** Not implemented yet
**Status:** PLANNED
