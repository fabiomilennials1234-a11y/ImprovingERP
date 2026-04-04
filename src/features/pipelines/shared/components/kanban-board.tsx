import { useState, useCallback, useMemo } from 'react'
import {
  DndContext,
  DragOverlay,
  closestCorners,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
} from '@dnd-kit/core'
import { Loader2 } from 'lucide-react'
import type { PipelineType } from '@/shared/types'
import { useHasRole } from '@/features/auth/hooks'
import { getPipelineColumns, PIPELINE_CONFIGS } from '../config'
import { useKanbanCards, groupCardsByStage } from '../hooks/use-kanban-cards'
import { useMoveCard } from '../hooks/use-move-card'
import type { KanbanCardWithRelations } from '../types'
import { KanbanColumn } from './kanban-column'
import { KanbanCard } from './kanban-card'
import { CardDetailSheet } from './card-detail-sheet'
import { CreateCardDialog } from './create-card-dialog'

interface KanbanBoardProps {
  pipeline: PipelineType
}

export function KanbanBoard({ pipeline }: KanbanBoardProps) {
  const { data: cards, isLoading, error } = useKanbanCards(pipeline)
  const moveCard = useMoveCard()
  const isAdmin = useHasRole('admin')
  const config = PIPELINE_CONFIGS[pipeline]
  const columns = getPipelineColumns(pipeline)

  const [activeCard, setActiveCard] = useState<KanbanCardWithRelations | null>(null)
  const [selectedCard, setSelectedCard] = useState<KanbanCardWithRelations | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
  )

  const cardsByStage = useMemo(
    () => (cards ? groupCardsByStage(cards, pipeline) : {}),
    [cards, pipeline],
  )

  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      const card = cards?.find((c) => c.id === event.active.id)
      if (card?.is_blocked && !isAdmin) return
      setActiveCard(card ?? null)
    },
    [cards, isAdmin],
  )

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      setActiveCard(null)
      const { active, over } = event
      if (!over || !cards) return

      const cardId = active.id as string
      const card = cards.find((c) => c.id === cardId)
      if (!card) return

      // Blocked cards can't be moved (unless admin)
      if (card.is_blocked && !isAdmin) return

      // Determine target stage
      const stageFromDrop = over.data.current?.stage as string | undefined
      const targetStage = stageFromDrop ?? card.stage

      // Calculate new position
      const targetCards = cardsByStage[targetStage] ?? []
      const overIndex = targetCards.findIndex((c) => c.id === over.id)
      const newPosition = overIndex >= 0 ? overIndex : targetCards.length

      if (card.stage === targetStage && card.position === newPosition) return

      moveCard.mutate({
        cardId,
        toStage: targetStage,
        toPosition: newPosition,
        pipeline,
      })
    },
    [cards, cardsByStage, isAdmin, moveCard, pipeline],
  )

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
        Erro ao carregar pipeline: {error.message}
      </div>
    )
  }

  return (
    <div className="flex h-[calc(100vh-7.5rem)] flex-col">
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-foreground text-xl font-semibold tracking-tight">
            Pipeline — {config.label}
          </h1>
          <p className="text-foreground-muted mt-1 text-sm">
            {cards?.length ?? 0} cards ativos
          </p>
        </div>
        {isAdmin && <CreateCardDialog pipeline={pipeline} />}
      </div>

      {/* Board */}
      <div className="flex-1 overflow-x-auto overflow-y-hidden pb-4">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="flex h-full gap-4">
            {columns.map((stage) => (
              <KanbanColumn
                key={stage.key}
                stage={stage}
                cards={cardsByStage[stage.key] ?? []}
                pipeline={pipeline}
                isAdmin={isAdmin}
                onCardClick={setSelectedCard}
              />
            ))}
          </div>

          <DragOverlay>
            {activeCard && (() => {
              const stageConfig = columns.find((c) => c.key === activeCard.stage)
              if (!stageConfig) return null
              return (
                <KanbanCard
                  card={activeCard}
                  stageConfig={stageConfig}
                  pipeline={pipeline}
                  isAdmin={isAdmin}
                  onClick={() => {}}
                  isDragOverlay
                />
              )
            })()}
          </DragOverlay>
        </DndContext>
      </div>

      {/* Detail sheet */}
      {selectedCard && (
        <CardDetailSheet
          card={selectedCard}
          pipeline={pipeline}
          isAdmin={isAdmin}
          onClose={() => { setSelectedCard(null) }}
        />
      )}
    </div>
  )
}
