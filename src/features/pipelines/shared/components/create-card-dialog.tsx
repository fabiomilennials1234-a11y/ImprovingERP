import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import * as Dialog from '@radix-ui/react-dialog'
import { Plus, X, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/shared/lib/supabase'
import type { PipelineType } from '@/shared/types'
import type { KanbanCard } from '@/shared/types/database'

interface CreateCardDialogProps {
  pipeline: PipelineType
}

export function CreateCardDialog({ pipeline }: CreateCardDialogProps) {
  const [open, setOpen] = useState(false)
  const [projectId, setProjectId] = useState('')
  const queryClient = useQueryClient()

  type ProjectWithClient = { id: string; title: string; client_id: string; clients: { name: string } | null }

  const { data: projects } = useQuery({
    queryKey: ['projects', 'active'],
    queryFn: async (): Promise<ProjectWithClient[]> => {
      const result = await supabase
        .from('projects')
        .select('id, title, client_id, clients(name)')
        .eq('status', 'active')
        .order('created_at', { ascending: false })

      if (result.error) throw result.error
      return result.data as unknown as ProjectWithClient[]
    },
    enabled: open,
  })

  const createCard = useMutation({
    mutationFn: async (selectedProjectId: string): Promise<KanbanCard> => {
      const result = await supabase
        .from('kanban_cards')
        .insert({
          project_id: selectedProjectId,
          pipeline_type: pipeline,
          stage: 'backlog',
          position: 0,
          sla_status: 'ok',
          started_at: new Date().toISOString(),
          stage_entered_at: new Date().toISOString(),
        })
        .select()
        .single()

      if (result.error) throw result.error
      return result.data as unknown as KanbanCard
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['kanban_cards', pipeline] })
      toast.success('Card criado no backlog')
      setProjectId('')
      setOpen(false)
    },
    onError: () => toast.error('Erro ao criar card'),
  })

  function handleSubmit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!projectId) return
    createCard.mutate(projectId)
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button className="bg-accent hover:bg-accent-hover flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-black transition">
          <Plus size={16} />
          Novo Card
        </button>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60" />
        <Dialog.Content className="bg-surface border-border fixed top-1/2 left-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border p-6 shadow-lg">
          <div className="mb-5 flex items-center justify-between">
            <Dialog.Title className="text-foreground text-lg font-semibold">
              Novo Card
            </Dialog.Title>
            <Dialog.Close className="text-foreground-subtle hover:text-foreground rounded-md p-1 transition">
              <X size={18} />
            </Dialog.Close>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="project-select"
                className="text-foreground-muted mb-1.5 block text-sm font-medium"
              >
                Projeto
              </label>
              <select
                id="project-select"
                value={projectId}
                onChange={(e) => { setProjectId(e.target.value) }}
                required
                className="bg-background border-border text-foreground focus:border-accent focus:ring-accent/20 w-full rounded-lg border px-3 py-2.5 text-sm outline-none transition focus:ring-2"
              >
                <option value="">Selecione um projeto</option>
                {projects?.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} — {p.clients?.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Dialog.Close className="text-foreground-muted hover:text-foreground rounded-lg px-4 py-2.5 text-sm font-medium transition">
                Cancelar
              </Dialog.Close>
              <button
                type="submit"
                disabled={!projectId || createCard.isPending}
                className="bg-accent hover:bg-accent-hover flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-black transition disabled:opacity-50"
              >
                {createCard.isPending && <Loader2 size={14} className="animate-spin" />}
                Criar Card
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
