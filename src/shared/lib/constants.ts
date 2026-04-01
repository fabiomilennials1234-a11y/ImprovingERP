import type { UserRole, PipelineType } from '@/shared/types'

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Admin',
  redator: 'Redator',
  filmmaker: 'Filmmaker',
  editor: 'Editor',
  cliente: 'Cliente',
}

export const PIPELINE_LABELS: Record<PipelineType, string> = {
  redator: 'Redator',
  filmmaker: 'Filmmaker',
  editor: 'Editor',
}

export const SLA_AT_RISK_THRESHOLD = 0.8
export const MAX_RESCHEDULES = 2
export const RESCHEDULE_MIN_HOURS = 48
