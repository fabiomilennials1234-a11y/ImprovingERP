import type { LucideIcon } from 'lucide-react'
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Calendar,
  CheckCircle2,
  CircleDot,
  Clock,
  XCircle,
} from 'lucide-react'

export type NotificationType =
  | 'sla_at_risk'
  | 'sla_overdue'
  | 'approval_pending'
  | 'approval_approved'
  | 'approval_rejected'
  | 'card_moved'
  | 'captacao_reminder'

export interface NotificationMeta {
  icon: LucideIcon
  colorClass: string
  label: string
}

const META_MAP: Record<NotificationType, NotificationMeta> = {
  sla_at_risk: { icon: Clock, colorClass: 'text-warning', label: 'SLA em risco' },
  sla_overdue: { icon: AlertTriangle, colorClass: 'text-danger', label: 'SLA atrasado' },
  approval_pending: { icon: CircleDot, colorClass: 'text-accent', label: 'Aprovacao pendente' },
  approval_approved: { icon: CheckCircle2, colorClass: 'text-success', label: 'Aprovado' },
  approval_rejected: { icon: XCircle, colorClass: 'text-danger', label: 'Rejeitado' },
  card_moved: { icon: ArrowRight, colorClass: 'text-info', label: 'Card movido' },
  captacao_reminder: { icon: Calendar, colorClass: 'text-accent', label: 'Lembrete de captacao' },
} as const

const FALLBACK_META: NotificationMeta = {
  icon: Bell,
  colorClass: 'text-foreground-muted',
  label: 'Notificacao',
}

export function getNotificationMeta(type: string): NotificationMeta {
  return (META_MAP as Record<string, NotificationMeta>)[type] ?? FALLBACK_META
}
