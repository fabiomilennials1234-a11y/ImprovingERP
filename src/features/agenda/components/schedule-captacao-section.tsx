import { useState } from 'react'
import { Calendar, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { useCreateCaptacao } from '../hooks/use-create-captacao'

interface ScheduleCaptacaoSectionProps {
  cardId: string
  onSuccess?: () => void
}

export function ScheduleCaptacaoSection({ cardId, onSuccess }: ScheduleCaptacaoSectionProps) {
  const [scheduledAt, setScheduledAt] = useState('')
  const [location, setLocation] = useState('')

  const createCaptacao = useCreateCaptacao()

  function handleSubmit(e: React.SyntheticEvent) {
    e.preventDefault()

    if (!scheduledAt) {
      toast.error('Selecione data e horario')
      return
    }

    const selectedDate = new Date(scheduledAt)
    if (selectedDate <= new Date()) {
      toast.error('A data deve ser no futuro')
      return
    }

    createCaptacao.mutate(
      {
        card_id: cardId,
        scheduled_at: selectedDate.toISOString(),
        location: location.trim() || undefined,
      },
      {
        onSuccess: () => {
          toast.success('Captacao agendada')
          setScheduledAt('')
          setLocation('')
          onSuccess?.()
        },
        onError: () => {
          toast.error('Erro ao agendar')
        },
      },
    )
  }

  return (
    <section className="border-border mt-4 border-t pt-4">
      <div className="mb-3 flex items-center gap-2">
        <Calendar className="text-foreground-muted h-3.5 w-3.5" />
        <h3 className="text-foreground-muted text-xs font-semibold uppercase tracking-wider">
          Agendar Captacao
        </h3>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <input
          type="datetime-local"
          value={scheduledAt}
          onChange={(e) => { setScheduledAt(e.target.value) }}
          required
          className="bg-background border-border text-foreground placeholder:text-foreground-subtle focus:border-accent focus:ring-accent/20 w-full rounded-lg border px-3 py-2.5 text-sm outline-none transition focus:ring-2"
        />

        <input
          type="text"
          value={location}
          onChange={(e) => { setLocation(e.target.value) }}
          placeholder="Local (opcional)"
          className="bg-background border-border text-foreground placeholder:text-foreground-subtle focus:border-accent focus:ring-accent/20 w-full rounded-lg border px-3 py-2.5 text-sm outline-none transition focus:ring-2"
        />

        <button
          type="submit"
          disabled={createCaptacao.isPending}
          className="bg-accent hover:bg-accent-hover flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-black transition-colors disabled:opacity-50"
        >
          {createCaptacao.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Calendar className="h-4 w-4" />
          )}
          Agendar
        </button>
      </form>
    </section>
  )
}
