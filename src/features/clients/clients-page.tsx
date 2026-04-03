import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Users, Loader2 } from 'lucide-react'
import { supabase } from '@/shared/lib/supabase'
import { useClients } from './hooks'
import { ClientCard } from './components/client-card'
import { CreateClientDialog } from './components/create-client-dialog'

export function ClientsPage() {
  const { data: clients, isLoading, error } = useClients()

  const { data: activeProjectClientIds } = useQuery({
    queryKey: ['projects', 'active-client-ids'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('projects')
        .select('client_id')
        .eq('status', 'active')

      if (error) throw error
      return new Set(data.map((p) => p.client_id as string))
    },
  })

  const { pending, active } = useMemo(() => {
    if (!clients) return { pending: [], active: [] }

    const ids = activeProjectClientIds ?? new Set<string>()
    return {
      pending: clients.filter((c) => !ids.has(c.id)),
      active: clients.filter((c) => ids.has(c.id)),
    }
  }, [clients, activeProjectClientIds])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={24} className="text-foreground-subtle animate-spin" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-danger py-10 text-center text-sm">
        Erro ao carregar clientes: {error.message}
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-foreground text-xl font-semibold tracking-tight">
            Clientes
          </h1>
          <p className="text-foreground-muted mt-1 text-sm">
            Gerencie onboarding e ativação no pipeline
          </p>
        </div>
        <CreateClientDialog />
      </div>

      {/* Onboarding Pendente */}
      {pending.length > 0 && (
        <section>
          <div className="mb-3 flex items-center gap-2">
            <div className="bg-warning-muted text-warning rounded-md px-2 py-0.5 text-xs font-semibold">
              {pending.length}
            </div>
            <h2 className="text-foreground-muted text-sm font-semibold">
              Onboarding Pendente
            </h2>
          </div>
          <div className="space-y-3">
            {pending.map((client) => (
              <ClientCard
                key={client.id}
                client={client}
                hasActiveProject={false}
              />
            ))}
          </div>
        </section>
      )}

      {/* Ativos no Pipeline */}
      {active.length > 0 && (
        <section>
          <div className="mb-3 flex items-center gap-2">
            <div className="bg-success-muted text-success rounded-md px-2 py-0.5 text-xs font-semibold">
              {active.length}
            </div>
            <h2 className="text-foreground-muted text-sm font-semibold">
              Ativos no Pipeline
            </h2>
          </div>
          <div className="space-y-3">
            {active.map((client) => (
              <ClientCard
                key={client.id}
                client={client}
                hasActiveProject={true}
              />
            ))}
          </div>
        </section>
      )}

      {/* Empty state */}
      {clients?.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20">
          <div className="bg-surface-raised mb-4 rounded-full p-4">
            <Users size={28} className="text-foreground-subtle" />
          </div>
          <p className="text-foreground-muted text-sm font-medium">
            Nenhum cliente cadastrado
          </p>
          <p className="text-foreground-subtle mt-1 text-xs">
            Clique em "Novo Cliente" para começar
          </p>
        </div>
      )}
    </div>
  )
}
