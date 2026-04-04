import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'
import { useCurrentUser } from '@/features/auth/hooks'
import type { Client, ClientInsert, ClientUpdate } from '@/shared/types'

const CLIENTS_KEY = ['clients'] as const

export function useClients() {
  const user = useCurrentUser()

  return useQuery({
    queryKey: [...CLIENTS_KEY, user?.id],
    queryFn: async () => {
      const result = await supabase
        .from('clients')
        .select('*')
        .order('created_at', { ascending: false })

      if (result.error) throw result.error
      return result.data as Client[]
    },
    enabled: Boolean(user?.id),
  })
}

export function useCreateClient() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: ClientInsert) => {
      const result = await supabase
        .from('clients')
        .insert(input)
        .select()
        .single()

      if (result.error) throw result.error
      return result.data as Client
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: CLIENTS_KEY })
    },
  })
}

export function useUpdateClient() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      id,
      ...update
    }: ClientUpdate & { id: string }) => {
      const result = await supabase
        .from('clients')
        .update(update)
        .eq('id', id)
        .select()
        .single()

      if (result.error) throw result.error
      return result.data as Client
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: CLIENTS_KEY })
    },
  })
}

export function useActivateClientPipeline() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (client: Client) => {
      // 1. Create project
      const projectResult = await supabase
        .from('projects')
        .insert({
          client_id: client.id,
          title: `${client.name} — Ciclo 1`,
          current_stage: 'backlog',
          current_assignee_role: 'redator',
          status: 'active',
          cycle_number: 1,
        })
        .select()
        .single()

      if (projectResult.error) throw projectResult.error
      const project = projectResult.data as { id: string }

      // 2. Create kanban card in redator backlog
      const cardResult = await supabase
        .from('kanban_cards')
        .insert({
          project_id: project.id,
          pipeline_type: 'redator',
          stage: 'backlog',
          position: 0,
          sla_status: 'ok',
          started_at: new Date().toISOString(),
          stage_entered_at: new Date().toISOString(),
        })

      if (cardResult.error) throw cardResult.error

      return project
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: CLIENTS_KEY })
      void queryClient.invalidateQueries({ queryKey: ['projects'] })
      void queryClient.invalidateQueries({ queryKey: ['kanban_cards'] })
    },
  })
}
