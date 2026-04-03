import { useState } from 'react'
import {
  CheckCircle2,
  Circle,
  Rocket,
  Loader2,
  ExternalLink,
} from 'lucide-react'
import { toast } from 'sonner'
import type { Client } from '@/shared/types'
import { cn } from '@/shared/lib/cn'
import { useUpdateClient, useActivateClientPipeline } from '../hooks'

interface OnboardingPanelProps {
  client: Client
}

export function OnboardingPanel({ client }: OnboardingPanelProps) {
  const [docUrl, setDocUrl] = useState(client.onboarding_doc_url ?? '')
  const updateClient = useUpdateClient()
  const activatePipeline = useActivateClientPipeline()

  const isComplete =
    client.onboarding_meeting_done && Boolean(client.onboarding_doc_url)

  function handleToggleMeeting() {
    updateClient.mutate(
      {
        id: client.id,
        onboarding_meeting_done: !client.onboarding_meeting_done,
      },
      {
        onError: () => toast.error('Erro ao atualizar reunião'),
      },
    )
  }

  function handleSaveDocUrl() {
    if (!docUrl.trim()) return
    updateClient.mutate(
      {
        id: client.id,
        onboarding_doc_url: docUrl.trim(),
      },
      {
        onSuccess: () => toast.success('Documento salvo'),
        onError: () => toast.error('Erro ao salvar documento'),
      },
    )
  }

  function handleActivate() {
    activatePipeline.mutate(client, {
      onSuccess: () =>
        toast.success(`${client.name} ativado no pipeline do Redator`),
      onError: () => toast.error('Erro ao ativar no pipeline'),
    })
  }

  return (
    <div className="space-y-4">
      <h4 className="text-foreground-muted text-xs font-semibold uppercase tracking-wider">
        Checklist de Onboarding
      </h4>

      {/* Meeting toggle */}
      <button
        onClick={handleToggleMeeting}
        disabled={updateClient.isPending}
        className="flex w-full items-center gap-3 text-left"
      >
        <div
          className={cn(
            'flex h-5 w-5 shrink-0 items-center justify-center rounded',
            client.onboarding_meeting_done
              ? 'text-success'
              : 'text-foreground-subtle',
          )}
        >
          {client.onboarding_meeting_done ? (
            <CheckCircle2 size={18} />
          ) : (
            <Circle size={18} />
          )}
        </div>
        <span
          className={cn(
            'text-sm',
            client.onboarding_meeting_done
              ? 'text-foreground'
              : 'text-foreground-muted',
          )}
        >
          Reunião de onboarding realizada
        </span>
      </button>

      {/* Doc URL input */}
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <div
            className={cn(
              'flex h-5 w-5 shrink-0 items-center justify-center rounded',
              client.onboarding_doc_url
                ? 'text-success'
                : 'text-foreground-subtle',
            )}
          >
            {client.onboarding_doc_url ? (
              <CheckCircle2 size={18} />
            ) : (
              <Circle size={18} />
            )}
          </div>
          <span
            className={cn(
              'text-sm',
              client.onboarding_doc_url
                ? 'text-foreground'
                : 'text-foreground-muted',
            )}
          >
            Documento de onboarding
          </span>
        </div>

        <div className="flex gap-2 pl-8">
          <input
            type="url"
            value={docUrl}
            onChange={(e) => { setDocUrl(e.target.value) }}
            placeholder="https://docs.google.com/..."
            className="bg-background border-border text-foreground placeholder:text-foreground-subtle focus:border-accent focus:ring-accent/20 w-full rounded-lg border px-3 py-2 text-sm outline-none transition focus:ring-2"
          />
          <button
            onClick={handleSaveDocUrl}
            disabled={
              !docUrl.trim() ||
              docUrl.trim() === client.onboarding_doc_url ||
              updateClient.isPending
            }
            className="bg-surface-raised text-foreground-muted hover:text-foreground shrink-0 rounded-lg px-3 py-2 text-sm font-medium transition disabled:opacity-40"
          >
            Salvar
          </button>
          {client.onboarding_doc_url && (
            <a
              href={client.onboarding_doc_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent hover:text-accent-hover flex shrink-0 items-center rounded-lg px-2 py-2 transition"
            >
              <ExternalLink size={16} />
            </a>
          )}
        </div>
      </div>

      {/* Activate button */}
      <div className="border-border border-t pt-4">
        <button
          onClick={handleActivate}
          disabled={!isComplete || activatePipeline.isPending}
          className={cn(
            'flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition',
            isComplete
              ? 'bg-accent hover:bg-accent-hover text-black'
              : 'bg-surface-raised text-foreground-subtle cursor-not-allowed',
          )}
        >
          {activatePipeline.isPending ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Rocket size={16} />
          )}
          {activatePipeline.isPending
            ? 'Ativando...'
            : 'Ativar no Pipeline'}
        </button>
        {!isComplete && (
          <p className="text-foreground-subtle mt-2 text-center text-xs">
            Complete todos os itens acima para ativar
          </p>
        )}
      </div>
    </div>
  )
}
