# Project Structure

**Root:** `/Volumes/Untitled/Improving`

## Directory Tree

```
src/
├── app/
│   ├── providers.tsx         # QueryClient, Router, Toaster
│   └── router.tsx            # All route definitions + type registration
├── features/
│   ├── auth/
│   │   ├── hooks.ts          # useAuthInit, useCurrentUser, signIn, signOut
│   │   ├── login-page.tsx    # Login form
│   │   ├── require-auth.tsx  # Auth + role guard component
│   │   └── store.ts          # Zustand auth store
│   ├── clients/
│   │   ├── clients-page.tsx  # Client management page (untracked)
│   │   ├── hooks.ts          # Client query hooks
│   │   └── components/       # client-card, create-client-dialog, onboarding-panel
│   └── pipelines/
│       ├── shared/
│       │   ├── types.ts      # StageConfig, PipelineConfig, KanbanCardWithRelations
│       │   ├── config.ts     # PIPELINE_CONFIGS map + helper functions
│       │   ├── lib/
│       │   │   ├── sla.ts    # Pure SLA calculation functions
│       │   │   └── __tests__/sla.test.ts
│       │   ├── hooks/
│       │   │   ├── use-kanban-cards.ts    # Query + Realtime subscription
│       │   │   ├── use-move-card.ts       # Drag-and-drop mutation
│       │   │   ├── use-card-approval.ts   # Approve/reject mutation
│       │   │   └── use-auto-transition.ts # Cross-pipeline transition
│       │   └── components/
│       │       ├── kanban-board.tsx        # DndContext shell
│       │       ├── kanban-column.tsx       # SortableContext column
│       │       ├── kanban-card.tsx         # Card with SLA bar + badges
│       │       ├── card-detail-sheet.tsx   # Side panel with tabs
│       │       └── create-card-dialog.tsx  # Admin card creation
│       ├── redator/redator-page.tsx
│       ├── filmmaker/filmmaker-page.tsx
│       └── editor/editor-page.tsx
├── shared/
│   ├── components/ui/
│   │   └── sidebar-nav.tsx   # Sidebar navigation
│   ├── hooks/                # (empty — shared hooks TBD)
│   ├── lib/
│   │   ├── cn.ts             # clsx + tailwind-merge utility
│   │   ├── constants.ts      # ROLE_LABELS, PIPELINE_LABELS, SLA thresholds
│   │   └── supabase.ts       # Supabase client singleton
│   └── types/
│       ├── database.ts       # All row/insert/update types
│       └── index.ts          # Re-exports
├── layouts/
│   ├── app-layout.tsx        # Sidebar + header + Outlet
│   └── auth-layout.tsx       # Centered auth layout
└── styles/
    └── globals.css           # Tailwind v4 @theme + base styles
```

## Where Things Live

**Authentication:** `src/features/auth/` (hooks, store, guard, login page)
**Pipelines:** `src/features/pipelines/` (shared config/components/hooks + per-pipeline pages)
**Clients:** `src/features/clients/` (page, components, hooks)
**Database types:** `src/shared/types/database.ts`
**Design system:** `src/styles/globals.css`
**Routing:** `src/app/router.tsx`
**Supabase config:** `supabase/` (config.toml, migrations/)

## Special Directories

**supabase/:** Supabase CLI project (migrations, config, seed)
**scripts/:** Utility scripts (setup, seed)
**.superpowers/:** Previous brainstorm sessions
**docs/:** Design specs and implementation plans
