import { formatDistanceToNow } from 'date-fns'
import { ptBR } from 'date-fns/locale'

import { cn } from '@/shared/lib/cn'
import type { Notification } from '@/shared/types'

import { getNotificationMeta } from '../lib/notification-meta'

// ── Types ──

interface NotificationItemProps {
  notification: Notification
  onClick: () => void
}

// ── Component ──

export function NotificationItem({ notification, onClick }: NotificationItemProps) {
  const { icon: Icon, colorClass } = getNotificationMeta(notification.type)
  const isUnread = notification.read_at === null

  const relativeTime = formatDistanceToNow(new Date(notification.created_at), {
    addSuffix: true,
    locale: ptBR,
  })

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex w-full items-start gap-3 px-4 py-3 text-left transition',
        'hover:bg-surface-raised',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-inset',
        'cursor-pointer',
        isUnread && 'border-l-2 border-accent bg-accent-muted/5',
        !isUnread && 'border-l-2 border-transparent opacity-60',
      )}
    >
      {/* Type icon */}
      <div
        className={cn(
          'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
          isUnread ? 'bg-surface-raised' : 'bg-surface',
        )}
        aria-hidden="true"
      >
        <Icon size={18} className={colorClass} />
      </div>

      {/* Content */}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground">
          {notification.title}
        </p>
        {notification.body && (
          <p className="mt-0.5 line-clamp-2 text-xs text-foreground-muted">
            {notification.body}
          </p>
        )}
      </div>

      {/* Relative time */}
      <span className="shrink-0 pt-0.5 text-xs text-foreground-subtle">
        {relativeTime}
      </span>
    </button>
  )
}
