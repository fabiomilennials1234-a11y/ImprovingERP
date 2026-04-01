import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'
import type { Client, ClientInsert, ClientUpdate } from '@/shared/types'

const CLIENTS_KEY = ['clients'] as const

export function useClients() {
  return useQuery({
    queryKey: CLIENTS_KEY,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('clients')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error
      return data as Client[]
    },
  })
}

export function useCreateClient() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: ClientInsert) => {
      const { data, error } = await supabase
        .from('clients')
        .insert(input)
        .select()
        .single()

      if (error) throw error
      return data as Client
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
      const { data, error } = await supabase
        .from('clients')
        .update(update)
        .eq('id', id)
        .select()
        .single()

      if (error) throw error
      return data as Client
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
      const { data: project, error: projectError } = await supabase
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

      if (projectError) throw projectError

      // 2. Create kanban card in redator backlog
      const { error: cardError } = await supabase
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

      if (cardError) throw cardError

      return project
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: CLIENTS_KEY })
      void queryClient.invalidateQueries({ queryKey: ['projects'] })
      void queryClient.invalidateQueries({ queryKey: ['kanban_cards'] })
    },
  })
}
