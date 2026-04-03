import { useState, useMemo, useCallback } from 'react'
import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/daygrid'
import timeGridPlugin from '@fullcalendar/timegrid'
import interactionPlugin from '@fullcalendar/interaction'
import type { EventClickArg, EventContentArg } from '@fullcalendar/core'
import ptBrLocale from '@fullcalendar/core/locales/pt-br'
import { Loader2, MapPin } from 'lucide-react'

import { useCurrentUser, useHasRole } from '@/features/auth/hooks'
import { useCaptacoes } from './hooks/use-captacoes'
import { mapCaptacaoToEvent, CAPTACAO_STATUS_COLORS } from './lib/calendar-utils'
import { FilmmakerFilter } from './components/filmmaker-filter'
import { CaptacaoPopover } from './components/captacao-popover'
import { RescheduleDialog } from './components/reschedule-dialog'
import type { CaptacaoWithRelations } from './types'

export function AgendaPage() {
  const user = useCurrentUser()
  const isAdmin = useHasRole('admin')

  // ── State ──
  const [filmmakerFilter, setFilmmakerFilter] = useState<string | null>(null)
  const [selectedCaptacao, setSelectedCaptacao] = useState<CaptacaoWithRelations | null>(null)
  const [popoverAnchor, setPopoverAnchor] = useState<{ x: number; y: number } | null>(null)
  const [rescheduleOpen, setRescheduleOpen] = useState(false)

  // ── Data ──
  // Admin: filter by selected filmmaker (or all). Filmmaker: always filter by own ID.
  const effectiveFilter = isAdmin ? filmmakerFilter ?? undefined : user?.id
  const { data: captacoes, isLoading, error, refetch } = useCaptacoes(effectiveFilter)

  const calendarEvents = useMemo(() => {
    if (!captacoes) return []
    return captacoes.map(mapCaptacaoToEvent)
  }, [captacoes])

  // ── Handlers ──
  const handleEventClick = useCallback((info: EventClickArg) => {
    const captacao = info.event.extendedProps.captacao as CaptacaoWithRelations
    setSelectedCaptacao(captacao)
    setPopoverAnchor({ x: info.jsEvent.clientX, y: info.jsEvent.clientY })
  }, [])

  const handlePopoverClose = useCallback(() => {
    setSelectedCaptacao(null)
    setPopoverAnchor(null)
  }, [])

  const handleRescheduleOpen = useCallback(() => {
    setRescheduleOpen(true)
    // Keep selectedCaptacao so RescheduleDialog can use it, but close popover
    setPopoverAnchor(null)
  }, [])

  const handleRescheduleClose = useCallback((open: boolean) => {
    setRescheduleOpen(open)
    if (!open) {
      setSelectedCaptacao(null)
    }
  }, [])

  // ── Custom event content ──
  const renderEventContent = useCallback((arg: EventContentArg) => {
    const captacao = arg.event.extendedProps.captacao as CaptacaoWithRelations
    const colors = CAPTACAO_STATUS_COLORS[captacao.status]

    return (
      <div className="flex items-center gap-1.5 overflow-hidden px-0.5">
        <span
          className="h-1.5 w-1.5 shrink-0 rounded-full"
          style={{ backgroundColor: colors.border }}
          aria-label={captacao.status}
        />
        <span className="truncate text-[11px] font-medium leading-tight">
          {captacao.card.project.client.name}
        </span>
        {captacao.location && (
          <MapPin size={10} className="shrink-0 opacity-60" />
        )}
      </div>
    )
  }, [])

  // ── Loading ──
  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="text-foreground-muted h-8 w-8 animate-spin" />
      </div>
    )
  }

  // ── Error ──
  if (error) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
        <p className="text-danger text-sm font-medium">
          Erro ao carregar captações.
        </p>
        <button
          type="button"
          onClick={() => { void refetch() }}
          className="bg-surface-raised text-foreground hover:bg-surface-raised/80 rounded-lg px-4 py-2 text-sm font-medium transition"
        >
          Tentar novamente
        </button>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col gap-6">
      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <h1 className="text-foreground text-2xl font-semibold tracking-tight">
          Agenda
        </h1>
        {isAdmin && (
          <FilmmakerFilter
            value={filmmakerFilter}
            onChange={setFilmmakerFilter}
          />
        )}
      </div>

      {/* ── Calendar ── */}
      <div className="flex-1">
        <FullCalendar
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          initialView="dayGridMonth"
          headerToolbar={{
            left: 'prev,next today',
            center: 'title',
            right: 'dayGridMonth,timeGridWeek,timeGridDay',
          }}
          locale={ptBrLocale}
          events={calendarEvents}
          eventClick={handleEventClick}
          eventContent={renderEventContent}
          height="auto"
          dayMaxEvents={3}
        />
      </div>

      {/* ── Captacao Popover ── */}
      {selectedCaptacao && popoverAnchor && (
        <CaptacaoPopover
          captacao={selectedCaptacao}
          anchorRect={popoverAnchor}
          onClose={handlePopoverClose}
          onReschedule={handleRescheduleOpen}
        />
      )}

      {/* ── Reschedule Dialog ── */}
      {selectedCaptacao && (
        <RescheduleDialog
          captacao={selectedCaptacao}
          open={rescheduleOpen}
          onOpenChange={handleRescheduleClose}
        />
      )}
    </div>
  )
}
