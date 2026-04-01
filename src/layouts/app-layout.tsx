import { Outlet } from '@tanstack/react-router'
import {
  LogOut,
  Bell,
  AlertTriangle,
} from 'lucide-react'
import { ROLE_LABELS } from '@/shared/lib/constants'
import { useCurrentUser, signOut } from '@/features/auth/hooks'
import { SidebarNav } from '@/shared/components/ui/sidebar-nav'

export function AppLayout() {
  const user = useCurrentUser()

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <aside className="bg-surface border-border flex w-60 shrink-0 flex-col border-r">
        {/* Logo */}
        <div className="border-border flex h-14 items-center border-b px-5">
          <span className="text-foreground text-lg font-semibold tracking-tight">
            Improving
          </span>
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto py-2">
          <SidebarNav />
        </div>

        {/* User footer */}
        {user && (
          <div className="border-border border-t px-4 py-3">
            <div className="flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-foreground truncate text-sm font-medium">
                  {user.full_name}
                </p>
                <p className="text-foreground-subtle text-xs">
                  {ROLE_LABELS[user.role]}
                </p>
              </div>
              <button
                onClick={() => void signOut()}
                className="text-foreground-subtle hover:text-foreground rounded-md p-1.5 transition"
                title="Sair"
              >
                <LogOut size={16} />
              </button>
            </div>
          </div>
        )}
      </aside>

      {/* Main content */}
      <main className="flex flex-1 flex-col overflow-hidden">
        {/* Top bar */}
        <header className="border-border flex h-14 shrink-0 items-center justify-end gap-3 border-b px-6">
          {user && user.role !== 'cliente' && (
            <WarningBadge />
          )}
          <NotificationBell />
        </header>

        {/* Page content */}
        <div className="flex flex-1 flex-col overflow-hidden p-6">
          <Outlet />
        </div>
      </main>
    </div>
  )
}

function NotificationBell() {
  return (
    <button className="text-foreground-muted hover:text-foreground relative rounded-md p-2 transition">
      <Bell size={18} />
      {/* Unread dot — will be wired to real data */}
    </button>
  )
}

function WarningBadge() {
  // Placeholder — will query warnings count
  const count = 0
  if (count === 0) return null

  return (
    <div className="bg-danger-muted text-danger flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium">
      <AlertTriangle size={14} />
      {count} advertência{count > 1 ? 's' : ''}
    </div>
  )
}
