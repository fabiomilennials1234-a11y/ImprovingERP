import type { EventInput } from '@fullcalendar/core'

import type { CaptacaoStatus } from '@/shared/types'
import type { CaptacaoWithRelations } from '../types'

// ── Status Color Map ──
// Uses resolved oklch values from the design system (globals.css).
// FullCalendar requires concrete color values — CSS custom properties won't work.

export const CAPTACAO_STATUS_COLORS: Record<
  CaptacaoStatus,
  { bg: string; border: string; text: string }
> = {
  confirmed: {
    bg: 'oklch(0.72 0.19 155 / 0.2)',
    border: 'oklch(0.72 0.19 155)',
    text: 'oklch(0.72 0.19 155)',
  },
  rescheduled: {
    bg: 'oklch(0.78 0.16 70 / 0.2)',
    border: 'oklch(0.78 0.16 70)',
    text: 'oklch(0.78 0.16 70)',
  },
  cancelled: {
    bg: 'oklch(0.65 0.22 25 / 0.2)',
    border: 'oklch(0.65 0.22 25)',
    text: 'oklch(0.65 0.22 25)',
  },
}

// ── Event Mapper ──

/**
 * Transforms a `CaptacaoWithRelations` into a FullCalendar `EventInput`.
 *
 * - `title` is the client name (most relevant label on the calendar).
 * - `start` is the scheduled capture datetime.
 * - Colors are derived from the captacao status.
 * - The full captacao object is passed via `extendedProps` so event handlers
 *   can access all related data without a second lookup.
 */
export function mapCaptacaoToEvent(captacao: CaptacaoWithRelations): EventInput {
  const colors = CAPTACAO_STATUS_COLORS[captacao.status]

  return {
    id: captacao.id,
    title: captacao.card.project.client.name,
    start: captacao.scheduled_at,
    backgroundColor: colors.bg,
    borderColor: colors.border,
    textColor: colors.text,
    extendedProps: {
      captacao,
    },
  }
}
