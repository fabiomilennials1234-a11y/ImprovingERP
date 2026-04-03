import { useState } from 'react'
import * as Popover from '@radix-ui/react-popover'
import { Bell } from 'lucide-react'

import { useUnreadCount } from '../hooks/use-unread-count'
import { NotificationDropdown } from './notification-dropdown'

// ── Component ──

export function NotificationBell() {
  const [open, setOpen] = useState(false)
  const { data: count } = useUnreadCount()

  const unread = count ?? 0
  const displayCount = unread > 9 ? '9+' : String(unread)

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          type="button"
          className="text-foreground-muted hover:text-foreground relative rounded-md p-2 transition"
          aria-label={
            unread > 0
              ? `Notificacoes — ${unread} nao lidas`
              : 'Notificacoes'
          }
        >
          <Bell size={18} aria-hidden="true" />

          {unread > 0 && (
            <span
              className="bg-danger absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-bold text-white"
              aria-hidden="true"
            >
              {displayCount}
            </span>
          )}
        </button>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={8}
          className="bg-surface-raised border-border z-50 rounded-xl border shadow-lg"
        >
          <NotificationDropdown onClose={() => { setOpen(false) }} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
