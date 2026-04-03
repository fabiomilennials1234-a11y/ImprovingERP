import {
  createRouter,
  createRoute,
  createRootRoute,
  redirect,
} from '@tanstack/react-router'
import { AppLayout } from '@/layouts/app-layout'
import { AuthLayout } from '@/layouts/auth-layout'
import { LoginPage } from '@/features/auth/login-page'
import { RequireAuth } from '@/features/auth/require-auth'
import { useAuthStore } from '@/features/auth/store'
import { ClientsPage } from '@/features/clients/clients-page'
import { RedatorPage } from '@/features/pipelines/redator/redator-page'
import { FilmmakerPage } from '@/features/pipelines/filmmaker/filmmaker-page'
import { EditorPage } from '@/features/pipelines/editor/editor-page'
import { DashboardPage } from '@/features/dashboard/dashboard-page'
import { AgendaPage } from '@/features/agenda/agenda-page'

// ── Root ──
const rootRoute = createRootRoute()

// ── Auth layout ──
const authLayoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'auth-layout',
  component: AuthLayout,
})

const loginRoute = createRoute({
  getParentRoute: () => authLayoutRoute,
  path: '/login',
  component: LoginPage,
  beforeLoad: () => {
    const { user } = useAuthStore.getState()
    // eslint-disable-next-line @typescript-eslint/only-throw-error -- TanStack Router API requires throwing redirect objects
    if (user) throw redirect({ to: '/' })
  },
})

// ── App layout (authenticated) ──
const appLayoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'app-layout',
  component: () => (
    <RequireAuth>
      <AppLayout />
    </RequireAuth>
  ),
})

// ── Dashboard (admin — all authenticated users land here, non-admin sees redirect) ──
const dashboardRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/',
  component: DashboardPage,
})

// ── Pipelines ──
const pipelineRedatorRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/pipeline/redator',
  component: () => (
    <RequireAuth roles={['admin', 'redator']}>
      <RedatorPage />
    </RequireAuth>
  ),
})

const pipelineFilmmakerRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/pipeline/filmmaker',
  component: () => (
    <RequireAuth roles={['admin', 'filmmaker']}>
      <FilmmakerPage />
    </RequireAuth>
  ),
})

const pipelineEditorRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/pipeline/editor',
  component: () => (
    <RequireAuth roles={['admin', 'editor']}>
      <EditorPage />
    </RequireAuth>
  ),
})

// ── Agenda ──
const agendaRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/agenda',
  component: () => (
    <RequireAuth roles={['admin', 'filmmaker']}>
      <AgendaPage />
    </RequireAuth>
  ),
})

// ── Clients ──
const clientsRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/clients',
  component: () => (
    <RequireAuth roles={['admin', 'redator']}>
      <ClientsPage />
    </RequireAuth>
  ),
})

// ── Client Portal ──
const portalRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/portal',
  component: () => (
    <RequireAuth roles={['cliente']}>
      <PageShell title="Meus Projetos" />
    </RequireAuth>
  ),
})

// ── Warnings ──
const warningsRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/warnings',
  component: () => (
    <RequireAuth roles={['admin']}>
      <PageShell title="Advertências" />
    </RequireAuth>
  ),
})

// ── Financial ──
const financialRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/financial',
  component: () => (
    <RequireAuth roles={['admin', 'redator', 'filmmaker', 'editor']}>
      <PageShell title="Financeiro" />
    </RequireAuth>
  ),
})

// ── Notifications ──
const notificationsRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/notifications',
  component: () => <PageShell title="Notificações" />,
})

// ── Route tree ──
const routeTree = rootRoute.addChildren([
  authLayoutRoute.addChildren([loginRoute]),
  appLayoutRoute.addChildren([
    dashboardRoute,
    pipelineRedatorRoute,
    pipelineFilmmakerRoute,
    pipelineEditorRoute,
    agendaRoute,
    clientsRoute,
    portalRoute,
    warningsRoute,
    financialRoute,
    notificationsRoute,
  ]),
])

export const router = createRouter({ routeTree })

// ── Type safety ──
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

// ── Temporary page shell (replaced as features are built) ──
function PageShell({ title }: { title: string }) {
  return (
    <div>
      <h1 className="text-foreground text-xl font-semibold tracking-tight">
        {title}
      </h1>
      <p className="text-foreground-muted mt-1 text-sm">
        Em construção.
      </p>
    </div>
  )
}
