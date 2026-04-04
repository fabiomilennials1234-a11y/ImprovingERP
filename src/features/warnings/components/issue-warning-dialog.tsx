import { useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { AlertTriangle, Loader2, X } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/shared/lib/cn'
import { useWarningCount } from '../hooks/use-warning-count'
import { useIssueWarning } from '../hooks/use-issue-warning'
import { nextLevel, WARNING_LEVEL_LABELS } from '../types'

interface IssueWarningDialogProps {
  userId: string
  userName: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function IssueWarningDialog({
  userId,
  userName,
  open,
  onOpenChange,
}: IssueWarningDialogProps) {
  const [justification, setJustification] = useState('')
  const { data: count = 0, isLoading: isCountLoading } =
    useWarningCount(userId)
  const issueWarning = useIssueWarning()

  const level = nextLevel(count)
  const limitReached = level === null

  function handleSubmit(e: React.SyntheticEvent) {
    e.preventDefault()
    if (!justification.trim() || limitReached) return

    issueWarning.mutate(
      { userId, level, justification: justification.trim() },
      {
        onSuccess: () => {
          toast.success('Advertência emitida')
          setJustification('')
          onOpenChange(false)
        },
        onError: () => {
          toast.error('Erro ao emitir advertência')
        },
      },
    )
  }

  function handleOpenChange(next: boolean) {
    if (!next) {
      setJustification('')
    }
    onOpenChange(next)
  }

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <Dialog.Content className="bg-surface border-border fixed top-1/2 left-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border p-6 shadow-lg">
          <div className="mb-5 flex items-center justify-between">
            <Dialog.Title className="text-foreground text-lg font-semibold">
              Emitir Advertência
            </Dialog.Title>
            <Dialog.Close className="text-foreground-subtle hover:text-foreground rounded-md p-1 transition">
              <X size={18} />
            </Dialog.Close>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Collaborator (read-only) */}
            <div>
              <label className="text-foreground-muted mb-1.5 block text-sm font-medium">
                Colaborador
              </label>
              <div className="bg-background border-border text-foreground w-full rounded-lg border px-3 py-2.5 text-sm opacity-70">
                {userName}
              </div>
            </div>

            {/* Auto-calculated level */}
            <div>
              <label className="text-foreground-muted mb-1.5 block text-sm font-medium">
                Nível
              </label>
              {isCountLoading ? (
                <div className="bg-background border-border flex items-center gap-2 rounded-lg border px-3 py-2.5 text-sm">
                  <Loader2 size={14} className="text-foreground-subtle animate-spin" />
                  <span className="text-foreground-subtle">Calculando...</span>
                </div>
              ) : limitReached ? (
                <div className="flex items-center gap-2 rounded-lg border border-danger/30 bg-danger-muted px-3 py-2.5 text-sm text-danger">
                  <AlertTriangle size={14} />
                  Limite de advertências atingido
                </div>
              ) : (
                <div className="bg-background border-border text-foreground w-full rounded-lg border px-3 py-2.5 text-sm opacity-70">
                  {WARNING_LEVEL_LABELS[level]}
                </div>
              )}
            </div>

            {/* Justification */}
            <div>
              <label
                htmlFor="warning-justification"
                className="text-foreground-muted mb-1.5 block text-sm font-medium"
              >
                Justificativa
              </label>
              <textarea
                id="warning-justification"
                required
                rows={4}
                value={justification}
                onChange={(e) => {
                  setJustification(e.target.value)
                }}
                className={cn(
                  'bg-background border-border text-foreground placeholder:text-foreground-subtle w-full rounded-lg border px-3 py-2.5 text-sm outline-none transition',
                  'focus:border-accent focus:ring-accent/20 focus:ring-2',
                  'resize-none',
                )}
                placeholder="Descreva o motivo da advertência..."
                disabled={limitReached}
                autoFocus
              />
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-2">
              <Dialog.Close className="text-foreground-muted hover:text-foreground rounded-lg px-4 py-2.5 text-sm font-medium transition">
                Cancelar
              </Dialog.Close>
              <button
                type="submit"
                disabled={
                  !justification.trim() ||
                  limitReached ||
                  issueWarning.isPending ||
                  isCountLoading
                }
                className="bg-accent hover:bg-accent-hover flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-white transition disabled:opacity-50"
              >
                {issueWarning.isPending && (
                  <Loader2 size={14} className="animate-spin" />
                )}
                Emitir
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
