import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Star } from 'lucide-react'
import { cn } from '@/shared/lib/cn'
import type { FeedbackWithProject } from '../hooks/use-my-feedbacks'

interface FeedbackHistoryProps {
  feedbacks: FeedbackWithProject[]
}

function StarDisplay({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5">
      {Array.from({ length: 5 }, (_, i) => {
        const filled = i < rating
        return (
          <Star
            key={i}
            size={16}
            strokeWidth={1.5}
            className={cn(
              filled ? 'text-accent' : 'text-foreground-subtle',
            )}
            fill={filled ? 'currentColor' : 'none'}
          />
        )
      })}
    </div>
  )
}

export function FeedbackHistory({ feedbacks }: FeedbackHistoryProps) {
  if (feedbacks.length === 0) return null

  return (
    <section>
      <h2 className="text-foreground-muted text-sm font-semibold uppercase tracking-wider">
        Histórico de feedbacks
      </h2>

      <div className="mt-4 space-y-3">
        {feedbacks.map((feedback) => (
          <div
            key={feedback.id}
            className="bg-surface border-border rounded-lg border p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-foreground text-sm font-medium">
                {feedback.project.title}
              </p>

              <StarDisplay rating={feedback.rating} />
            </div>

            {feedback.text && (
              <p className="text-foreground-muted mt-2 text-sm leading-relaxed">
                {feedback.text}
              </p>
            )}

            <p className="text-foreground-subtle mt-2 text-xs">
              {format(new Date(feedback.created_at), "dd MMM yyyy 'às' HH:mm", {
                locale: ptBR,
              })}
            </p>
          </div>
        ))}
      </div>
    </section>
  )
}
