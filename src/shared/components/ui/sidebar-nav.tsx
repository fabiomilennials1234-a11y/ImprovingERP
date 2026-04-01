import { Link, useMatchRoute } from '@tanstack/react-router'
import {
  LayoutDashboard,
  FileText,
  Video,
  Film,
  Calendar,
  Users,
  AlertTriangle,
  DollarSign,
  Bell,
  type LucideIcon,
} from 'lucide-react'
import type { UserRole } from '@/shared/types'
import { cn } from '@/shared/lib/cn'
import { useCurrentUser } from '@/features/auth/hooks'

interface NavItem {
  label: string
  to: string
  icon: LucideIcon
  roles: UserRole[]
}

const NAV_ITEMS: NavItem[] = [
  {
    label: 'Dashboard',
    to: '/',
    icon: LayoutDashboard,
    roles: ['admin'],
  },
  {
    label: 'Redator',
    to: '/pipeline/redator',
    icon: FileText,
    roles: ['admin', 'redator'],
  },
  {
    label: 'Filmmaker',
    to: '/pipeline/filmmaker',
    icon: Video,
    roles: ['admin', 'filmmaker'],
  },
  {
    label: 'Editor',
    to: '/pipeline/editor',
    icon: Film,
    roles: ['admin', 'editor'],
  },
  {
    label: 'Agenda',
    to: '/agenda',
    icon: Calendar,
    roles: ['admin', 'filmmaker'],
  },
  {
    label: 'Clientes',
    to: '/clients',
    icon: Users,
    roles: ['admin', 'redator'],
  },
  {
    label: 'Meus Projetos',
    to: '/portal',
    icon: LayoutDashboard,
    roles: ['cliente'],
  },
  {
    label: 'Advertências',
    to: '/warnings',
    icon: AlertTriangle,
    roles: ['admin'],
  },
  {
    label: 'Financeiro',
    to: '/financial',
    icon: DollarSign,
    roles: ['admin', 'redator', 'filmmaker', 'editor'],
  },
  {
    label: 'Notificações',
    to: '/notifications',
    icon: Bell,
    roles: ['admin', 'redator', 'filmmaker', 'editor', 'cliente'],
  },
]

export function SidebarNav() {
  const user = useCurrentUser()
  const matchRoute = useMatchRoute()

  if (!user) return null

  const visibleItems = NAV_ITEMS.filter((item) =>
    item.roles.includes(user.role),
  )

  return (
    <nav className="flex flex-col gap-1 px-3 py-2">
      {visibleItems.map((item) => {
        const isActive = matchRoute({ to: item.to, fuzzy: true })
        const Icon = item.icon

        return (
          <Link
            key={item.to}
            to={item.to}
            className={cn(
              'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition',
              isActive
                ? 'bg-accent-muted text-accent'
                : 'text-foreground-muted hover:bg-surface-raised hover:text-foreground',
            )}
          >
            <Icon size={18} />
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}
