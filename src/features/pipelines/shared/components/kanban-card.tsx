import type { StageConfig, KanbanCardWithRelations } from '../types'

interface KanbanCardProps {
  card: KanbanCardWithRelations
  stageConfig: StageConfig
  pipeline: string
  isAdmin: boolean
  onClick: () => void
  isDragOverlay?: boolean
}

export function KanbanCard(_props: KanbanCardProps) {
  return <div>Card stub</div>
}
