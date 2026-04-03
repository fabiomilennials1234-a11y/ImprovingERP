import { Bell, CheckCheck, Loader2 } from 'lucide-react'

import { cn } from '@/shared/lib/cn'

import { useMarkAllRead } from '../hooks/use-mark-all-read'
import { useMarkAsRead } from '../hooks/use-mark-as-read'
import { useNotifications } from '../hooks/use-notifications'
import { NotificationItem } from './notification-item'

// ── Types ──

interface NotificationDropdownProps {
  onClose: () => void
}

// ── Component ──

export function NotificationDropdown({ onClose }: NotificationDropdownProps) {
  const { data: notifications, isLoading } = useNotifications()
  const markAsRead = useMarkAsRead()
  const markAllRead = useMarkAllRead()

  const hasNotifications = notifications && notifications.length > 0
  const allRead =
    notifications?.every((n) => n.read_at !== null) ?? true

  function handleItemClick(notificationId: string, readAt: string | null) {
    if (readAt === null) {
      markAsRead.mutate(notificationId)
    }
    onClose()
  }

  function handleMarkAllRead() {
    markAllRead.mutate()
  }

  return (
    <div className="w-96 max-h-[480px] flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h2 className="text-sm font-semibold text-foreground">Notificacoes</h2>

        <button
          type="button"
          disabled={!hasNotifications || allRead || markAllRead.isPending}
          onClick={handleMarkAllRead}
          className={cn(
            'flex items-center gap-1 text-xs transition',
            'text-accent hover:text-accent-hover',
            'disabled:pointer-events-none disabled:opacity-40',
            'cursor-pointer',
          )}
        >
          <CheckCheck size={14} aria-hidden="true" />
          Marcar todas
        </button>
      </div>

      {/* Body */}
      {isLoading && (
        <div className="flex flex-1 items-center justify-center py-12">
          <Loader2
            size={24}
            className="animate-spin text-foreground-muted"
            aria-label="Carregando notificacoes"
          />
        </div>
      )}

      {!isLoading && !hasNotifications && (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 py-12">
          <Bell size={32} className="text-foreground-subtle" aria-hidden="true" />
          <p className="text-sm text-foreground-muted">Nenhuma notificacao</p>
        </div>
      )}

      {!isLoading && hasNotifications && (
        <div className="flex-1 overflow-y-auto">
          {notifications.map((notification, index) => (
            <div
              key={notification.id}
              className={cn(
                index < notifications.length - 1 && 'border-b border-border-subtle',
              )}
            >
              <NotificationItem
                notification={notification}
                onClick={() => {
                  handleItemClick(notification.id, notification.read_at)
                }}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
