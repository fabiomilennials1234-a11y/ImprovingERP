import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import * as Dialog from '@radix-ui/react-dialog'
import { X, Loader2, CalendarClock } from 'lucide-react'
import { toast } from 'sonner'
import { useRescheduleCaptacao } from '../hooks/use-reschedule-captacao'
import { RESCHEDULE_MIN_HOURS } from '@/shared/lib/constants'
import type { CaptacaoWithRelations } from '../types'

interface RescheduleDialogProps {
  captacao: CaptacaoWithRelations
  open: boolean
  onOpenChange: (open: boolean) => void
}

const schema = z.object({
  date: z.string().min(1, 'Data obrigatória'),
  time: z.string().min(1, 'Horário obrigatório'),
  justification: z.string().min(1, 'Justificativa obrigatória'),
})

type FormValues = z.infer<typeof schema>

export function RescheduleDialog({
  captacao,
  open,
  onOpenChange,
}: RescheduleDialogProps) {
  const reschedule = useRescheduleCaptacao()

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      date: '',
      time: '',
      justification: '',
    },
  })

  const inputClassName =
    'bg-background border-border text-foreground placeholder:text-foreground-subtle focus:border-accent focus:ring-accent/20 w-full rounded-lg border px-3 py-2.5 text-sm outline-none transition focus:ring-2'

  function onSubmit(values: FormValues) {
    const combined = new Date(`${values.date}T${values.time}`)
    const minDate = new Date(
      Date.now() + RESCHEDULE_MIN_HOURS * 60 * 60 * 1000,
    )

    if (combined < minDate) {
      toast.error(
        `Nova data deve ser no mínimo ${String(RESCHEDULE_MIN_HOURS)}h a partir de agora`,
      )
      return
    }

    reschedule.mutate(
      {
        captacaoId: captacao.id,
        cardId: captacao.card_id,
        newDate: combined.toISOString(),
        justification: values.justification,
        currentRescheduleCount: captacao.reschedule_count,
        currentNotes: captacao.notes,
      },
      {
        onSuccess: () => {
          toast.success('Captação remarcada com sucesso')
          reset()
          onOpenChange(false)
        },
        onError: (error) => {
          toast.error(
            error instanceof Error
              ? error.message
              : 'Erro ao remarcar captação',
          )
        },
      },
    )
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <Dialog.Content className="bg-surface border-border fixed top-1/2 left-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border p-6 shadow-lg">
          <div className="mb-5 flex items-center justify-between">
            <Dialog.Title className="text-foreground flex items-center gap-2 text-lg font-semibold">
              <CalendarClock size={20} className="text-accent" />
              Remarcar Captação
            </Dialog.Title>
            <Dialog.Close className="text-foreground-subtle hover:text-foreground rounded-md p-1 transition">
              <X size={18} />
            </Dialog.Close>
          </div>

          <p className="text-foreground-muted mb-5 text-sm">
            {captacao.card.project.title} —{' '}
            {captacao.card.project.client.name}
          </p>

          <form
            onSubmit={(e) => {
              void handleSubmit(onSubmit)(e)
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="reschedule-date"
                  className="text-foreground-muted mb-1.5 block text-sm font-medium"
                >
                  Nova data
                </label>
                <input
                  id="reschedule-date"
                  type="date"
                  {...register('date')}
                  className={inputClassName}
                />
                {errors.date && (
                  <p className="mt-1 text-xs text-red-400">
                    {errors.date.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="reschedule-time"
                  className="text-foreground-muted mb-1.5 block text-sm font-medium"
                >
                  Horário
                </label>
                <input
                  id="reschedule-time"
                  type="time"
                  {...register('time')}
                  className={inputClassName}
                />
                {errors.time && (
                  <p className="mt-1 text-xs text-red-400">
                    {errors.time.message}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="reschedule-justification"
                className="text-foreground-muted mb-1.5 block text-sm font-medium"
              >
                Justificativa
              </label>
              <textarea
                id="reschedule-justification"
                rows={3}
                {...register('justification')}
                className={inputClassName}
                placeholder="Motivo da remarcação..."
              />
              {errors.justification && (
                <p className="mt-1 text-xs text-red-400">
                  {errors.justification.message}
                </p>
              )}
            </div>

            <p className="text-foreground-subtle text-xs">
              A nova data deve ser no mínimo{' '}
              {String(RESCHEDULE_MIN_HOURS)}h a partir de agora.
            </p>

            <div className="flex justify-end gap-3 pt-2">
              <Dialog.Close className="text-foreground-muted hover:text-foreground rounded-lg px-4 py-2.5 text-sm font-medium transition">
                Cancelar
              </Dialog.Close>
              <button
                type="submit"
                disabled={reschedule.isPending}
                className="bg-accent hover:bg-accent-hover flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-black transition disabled:opacity-50"
              >
                {reschedule.isPending && (
                  <Loader2 size={14} className="animate-spin" />
                )}
                Remarcar
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
