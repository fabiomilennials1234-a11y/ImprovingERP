import type { WarningLevel } from '@/shared/types'

export interface WarningWithIssuer {
  id: string
  user_id: string
  issued_by: string
  level: WarningLevel
  justification: string
  acknowledged_at: string | null
  created_at: string
  issuer: {
    id: string
    full_name: string
  }
}

export const WARNING_LEVEL_LABELS: Record<WarningLevel, string> = {
  first: '1a Advertencia',
  second: '2a Advertencia',
  third: '3a Advertencia',
}

const LEVEL_ORDER: WarningLevel[] = ['first', 'second', 'third']

export function nextLevel(currentCount: number): WarningLevel | null {
  return currentCount < 3 ? (LEVEL_ORDER[currentCount] ?? null) : null
}
