import { useState } from 'react'
import { Loader2, Shield } from 'lucide-react'
import { toast } from 'sonner'
import { useMyWarnings } from './hooks/use-my-warnings'
import { useAcknowledgeWarning } from './hooks/use-acknowledge-warning'
import { WarningCard } from './components/warning-card'

export function WarningsPage() {
  const { data: warnings, isLoading, error, refetch } = useMyWarnings()
  const acknowledgeWarning = useAcknowledgeWarning()
  const [acknowledgingId, setAcknowledgingId] = useState<string | null>(null)

  function handleAcknowledge(warningId: string) {
    setAcknowledgingId(warningId)
    acknowledgeWarning.mutate(warningId, {
      onSuccess: () => {
        toast.success('Advertência confirmada')
        setAcknowledgingId(null)
      },
      onError: () => {
        toast.error('Erro ao confirmar')
        setAcknowledgingId(null)
      },
    })
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={24} className="text-foreground-subtle animate-spin" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center gap-3 py-20">
        <p className="text-danger text-sm">
          Erro ao carregar advertências: {error.message}
        </p>
        <button
          type="button"
          onClick={() => {
            void refetch()
          }}
          className="text-foreground-muted hover:text-foreground text-sm underline transition"
        >
          Tentar novamente
        </button>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-foreground text-xl font-semibold tracking-tight">
        Advertências
      </h1>

      {warnings && warnings.length > 0 ? (
        <div className="space-y-4">
          {warnings.map((warning) => (
            <WarningCard
              key={warning.id}
              warning={warning}
              onAcknowledge={handleAcknowledge}
              isAcknowledging={acknowledgingId === warning.id}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20">
          <div className="bg-surface-raised mb-4 rounded-full p-4">
            <Shield size={28} className="text-foreground-subtle" />
          </div>
          <p className="text-foreground-muted text-sm font-medium">
            Nenhuma advertência
          </p>
        </div>
      )}
    </div>
  )
}
