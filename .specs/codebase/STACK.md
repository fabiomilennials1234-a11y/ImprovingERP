# Tech Stack

**Analyzed:** 2026-04-03

## Core

- Framework: React 19.2 + TypeScript 5.9 (strict mode)
- Build: Vite 8 + SWC (via @vitejs/plugin-react-swc)
- Runtime: Browser SPA (no SSR)
- Package manager: pnpm
- Target: ES2023

## Frontend

- UI Framework: React 19 + Radix UI primitives (dialog, tabs, select, avatar, dropdown-menu, popover, scroll-area, tooltip, checkbox, switch, separator, label, slot)
- Styling: Tailwind CSS v4 (via @tailwindcss/vite plugin) + tailwind-merge + clsx + class-variance-authority
- Routing: TanStack Router 1.168 (type-safe, Zod search params)
- Server State: TanStack Query v5.96 (cache, optimistic updates, background refetch)
- Client State: Zustand 5.0 (UI-only ephemeral state)
- Forms: React Hook Form 7.72 + @hookform/resolvers + Zod 4.3
- Drag & Drop: dnd-kit (core 6.3 + sortable 10.0)
- Calendar: FullCalendar 6.1 (core, daygrid, timegrid, interaction, react)
- Dates: date-fns 4.1
- Icons: Lucide React 1.7
- Toasts: Sonner 2.0

## Backend

- BaaS: Supabase (Auth, Postgres, Realtime, Storage, Edge Functions)
- Client: @supabase/supabase-js 2.101
- RLS: Enabled on all tables
- Realtime: kanban_cards, notifications, approvals

## Testing

- Unit: Vitest 4.1 (globals: false)
- E2E: Not configured yet

## Development Tools

- Linting: ESLint 10 + typescript-eslint 8.58
- Formatting: Prettier 3.8 + prettier-plugin-tailwindcss
- Devtools: TanStack Query Devtools, TanStack Router Devtools
