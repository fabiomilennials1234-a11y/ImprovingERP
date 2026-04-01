import type { PipelineType } from '@/shared/types'
import type { KanbanCardWithRelations } from '../types'

interface CardDetailSheetProps {
  card: KanbanCardWithRelations
  pipeline: PipelineType
  isAdmin: boolean
  onClose: () => void
}

export function CardDetailSheet(_props: CardDetailSheetProps) {
  return <div>Detail stub</div>
}
