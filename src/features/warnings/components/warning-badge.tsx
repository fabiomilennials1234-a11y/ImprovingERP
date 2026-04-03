import { AlertTriangle } from 'lucide-react'
import { useUnacknowledgedCount } from '../hooks/use-unacknowledged-count'
import { useHasRole } from '@/features/auth/hooks'

export function WarningBadge() {
  const isStaff = useHasRole('redator', 'filmmaker', 'editor')
  const { data: count } = useUnacknowledgedCount()

  if (!isStaff || !count) return null

  return (
    <div className="bg-danger-muted text-danger flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium">
      <AlertTriangle size={14} />
      {count} advertência{count > 1 ? 's' : ''}
    </div>
  )
}
