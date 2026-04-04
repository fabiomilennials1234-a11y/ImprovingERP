import { useState } from 'react'
import {
  CheckCircle2,
  Circle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'
import type { Client } from '@/shared/types'
import { cn } from '@/shared/lib/cn'
import { OnboardingPanel } from './onboarding-panel'

interface ClientCardProps {
  client: Client
  hasActiveProject: boolean
}

export function ClientCard({ client, hasActiveProject }: ClientCardProps) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div className="bg-surface border-border rounded-xl border">
      <button
        onClick={() => { setExpanded(!expanded) }}
        className="flex w-full items-center justify-between px-5 py-4 text-left"
      >
        <div className="flex items-center gap-4">
          <div className="bg-accent-muted text-accent flex h-10 w-10 items-center justify-center rounded-lg text-sm font-semibold">
            {client.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <h3 className="text-foreground text-sm font-medium">
              {client.name}
            </h3>
            <div className="flex items-center gap-2">
              {client.contact_email && (
                <p className="text-foreground-subtle text-xs">
                  {client.contact_email}
                </p>
              )}
              {client.monthly_value > 0 && (
                <span className="text-success text-xs font-medium">
                  R$ {client.monthly_value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  /mês
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {hasActiveProject ? (
            <span className="bg-success-muted text-success rounded-md px-2.5 py-1 text-xs font-medium">
              No pipeline
            </span>
          ) : (
            <OnboardingBadges client={client} />
          )}
          {expanded ? (
            <ChevronUp size={16} className="text-foreground-subtle" />
          ) : (
            <ChevronDown size={16} className="text-foreground-subtle" />
          )}
        </div>
      </button>

      {expanded && !hasActiveProject && (
        <div className="border-border border-t px-5 py-4">
          <OnboardingPanel client={client} />
        </div>
      )}

      {expanded && hasActiveProject && (
        <div className="border-border border-t px-5 py-4">
          <p className="text-foreground-muted text-sm">
            Cliente ativo no pipeline. Gerencie pelo Kanban do Redator.
          </p>
        </div>
      )}
    </div>
  )
}

function OnboardingBadges({ client }: { client: Client }) {
  return (
    <div className="flex items-center gap-2">
      <span
        className={cn(
          'flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium',
          client.onboarding_meeting_done
            ? 'bg-success-muted text-success'
            : 'bg-surface-raised text-foreground-subtle',
        )}
      >
        {client.onboarding_meeting_done ? (
          <CheckCircle2 size={12} />
        ) : (
          <Circle size={12} />
        )}
        Reunião
      </span>
      <span
        className={cn(
          'flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium',
          client.onboarding_doc_url
            ? 'bg-success-muted text-success'
            : 'bg-surface-raised text-foreground-subtle',
        )}
      >
        {client.onboarding_doc_url ? (
          <CheckCircle2 size={12} />
        ) : (
          <Circle size={12} />
        )}
        Documento
      </span>
    </div>
  )
}
