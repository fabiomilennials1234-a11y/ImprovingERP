import type { SlaStatus } from '@/shared/types'

const AT_RISK_THRESHOLD = 0.8

/**
 * Calculate SLA progress as a fraction (0 = just started, 1 = deadline, >1 = overdue).
 * Returns 0 if slaHours is 0 (no SLA for this stage).
 */
export function calcSlaProgress(
  stageEnteredAt: string,
  slaHours: number,
  now: Date = new Date(),
): number {
  if (slaHours <= 0) return 0

  const entered = new Date(stageEnteredAt)
  const elapsedMs = now.getTime() - entered.getTime()
  const totalMs = slaHours * 60 * 60 * 1000

  return elapsedMs / totalMs
}

/**
 * Derive SLA status from progress fraction.
 */
export function calcSlaStatus(progress: number): SlaStatus {
  if (progress >= 1) return 'overdue'
  if (progress >= AT_RISK_THRESHOLD) return 'at_risk'
  return 'ok'
}

/**
 * Format time remaining as a human-readable string in Portuguese.
 * Returns empty string if no SLA (slaHours === 0).
 */
export function formatTimeRemaining(
  stageEnteredAt: string,
  slaHours: number,
  now: Date = new Date(),
): string {
  if (slaHours <= 0) return ''

  const entered = new Date(stageEnteredAt)
  const deadlineMs = entered.getTime() + slaHours * 60 * 60 * 1000
  const remainingMs = deadlineMs - now.getTime()

  if (remainingMs <= 0) {
    const overdueMs = Math.abs(remainingMs)
    return `Atrasado ${formatDuration(overdueMs)}`
  }

  const duration = formatDuration(remainingMs)
  const isDays = duration.endsWith('d')
  const value = parseInt(duration, 10)
  const singular = !isDays && value === 1
  return `${duration} restante${singular ? '' : 's'}`
}

function formatDuration(ms: number): string {
  const hours = Math.ceil(ms / (60 * 60 * 1000))
  if (hours >= 24) {
    const days = Math.floor(hours / 24)
    return `${days}d`
  }
  return `${hours}h`
}
