import { useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { X, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { StarRating } from './star-rating'
import { useSubmitFeedback } from '../hooks/use-submit-feedback'

interface FeedbackDialogProps {
  projectId: string
  clientId: string
  projectTitle: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function FeedbackDialog({
  projectId,
  clientId,
  projectTitle,
  open,
  onOpenChange,
}: FeedbackDialogProps) {
  const [rating, setRating] = useState(0)
  const [text, setText] = useState('')
  const submitFeedback = useSubmitFeedback()

  function resetForm() {
    setRating(0)
    setText('')
  }

  function handleOpenChange(next: boolean) {
    if (!next) resetForm()
    onOpenChange(next)
  }

  function handleSubmit(e: React.SyntheticEvent) {
    e.preventDefault()
    if (rating < 1) return

    submitFeedback.mutate(
      {
        project_id: projectId,
        client_id: clientId,
        rating,
        text: text.trim() || null,
      },
      {
        onSuccess: () => {
          toast.success('Feedback enviado')
          resetForm()
          onOpenChange(false)
        },
        onError: () => {
          toast.error('Erro ao enviar feedback')
        },
      },
    )
  }

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <Dialog.Content className="bg-surface border-border fixed top-1/2 left-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border p-6 shadow-lg">
          <div className="mb-5 flex items-center justify-between">
            <Dialog.Title className="text-foreground text-lg font-semibold">
              Enviar Feedback
            </Dialog.Title>
            <Dialog.Close className="text-foreground-subtle hover:text-foreground rounded-md p-1 transition">
              <X size={18} />
            </Dialog.Close>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="feedback-project"
                className="text-foreground-muted mb-1.5 block text-sm font-medium"
              >
                Projeto
              </label>
              <input
                id="feedback-project"
                type="text"
                readOnly
                value={projectTitle}
                className="bg-background border-border text-foreground w-full cursor-default rounded-lg border px-3 py-2.5 text-sm opacity-70 outline-none"
              />
            </div>

            <div>
              <span className="text-foreground-muted mb-1.5 block text-sm font-medium">
                Avaliação
              </span>
              <StarRating value={rating} onChange={setRating} />
              {rating < 1 && (
                <p className="text-foreground-subtle mt-1 text-xs">
                  Selecione ao menos 1 estrela
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="feedback-text"
                className="text-foreground-muted mb-1.5 block text-sm font-medium"
              >
                Comentário{' '}
                <span className="text-foreground-subtle font-normal">
                  (opcional)
                </span>
              </label>
              <textarea
                id="feedback-text"
                rows={4}
                value={text}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => { setText(e.target.value) }}
                className="bg-background border-border text-foreground placeholder:text-foreground-subtle focus:border-accent focus:ring-accent/20 w-full resize-none rounded-lg border px-3 py-2.5 text-sm outline-none transition focus:ring-2"
                placeholder="Deixe um comentário sobre o projeto..."
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Dialog.Close className="text-foreground-muted hover:text-foreground rounded-lg px-4 py-2.5 text-sm font-medium transition">
                Cancelar
              </Dialog.Close>
              <button
                type="submit"
                disabled={rating < 1 || submitFeedback.isPending}
                className="bg-accent hover:bg-accent-hover flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-white transition disabled:opacity-50"
              >
                {submitFeedback.isPending && (
                  <Loader2 size={14} className="animate-spin" />
                )}
                Enviar
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
