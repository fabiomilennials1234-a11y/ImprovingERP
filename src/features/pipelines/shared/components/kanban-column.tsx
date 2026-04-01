import { useDroppable } from '@dnd-kit/core'
import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import type { StageConfig, KanbanCardWithRelations } from '../types'
import { KanbanCard } from './kanban-card'

interface KanbanColumnProps {
  stage: StageConfig
  cards: KanbanCardWithRelations[]
  pipeline: string
  isAdmin: boolean
  onCardClick: (card: KanbanCardWithRelations) => void
}

export function KanbanColumn({
  stage,
  cards,
  pipeline,
  isAdmin,
  onCardClick,
}: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: stage.key,
    data: { stage: stage.key },
  })

  const cardIds = cards.map((c) => c.id)

  return (
    <div className="flex w-[272px] shrink-0 flex-col">
      {/* Column header */}
      <div className="mb-3 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span className="text-foreground-muted text-xs font-semibold uppercase tracking-wide">
            {stage.label}
          </span>
          <span className="bg-surface-raised text-foreground-subtle rounded px-1.5 py-0.5 text-[10px] font-medium tabular-nums">
            {cards.length}
          </span>
        </div>
      </div>

      {/* Drop zone */}
      <div
        ref={setNodeRef}
        className={`flex flex-1 flex-col gap-2 rounded-xl p-2 transition-colors ${
          isOver ? 'bg-accent-muted' : 'bg-surface'
        }`}
      >
        <SortableContext items={cardIds} strategy={verticalListSortingStrategy}>
          {cards.map((card) => (
            <KanbanCard
              key={card.id}
              card={card}
              stageConfig={stage}
              pipeline={pipeline}
              isAdmin={isAdmin}
              onClick={() => { onCardClick(card) }}
            />
          ))}
        </SortableContext>

        {cards.length === 0 && (
          <div className="flex items-center justify-center rounded-lg border border-dashed border-border py-8">
            <span className="text-foreground-subtle text-xs">Vazio</span>
          </div>
        )}
      </div>
    </div>
  )
}
