import type { PipelineType } from '@/shared/types'

export interface StageConfig {
  key: string
  label: string
  slaHours: number
  approval?: {
    role: 'admin' | 'cliente'
    onReject: string
  }
  autoTransition?: {
    toPipeline: PipelineType
    toStage: string
  }
  isTerminal?: boolean
}

export interface PipelineConfig {
  type: PipelineType
  label: string
  stages: StageConfig[]
  ajustesStage: StageConfig
}

/** Card with joined project + client data for display */
export interface KanbanCardWithRelations {
  id: string
  project_id: string
  pipeline_type: PipelineType
  stage: string
  position: number
  assignee_id: string | null
  started_at: string | null
  completed_at: string | null
  sla_deadline: string | null
  sla_status: string
  is_blocked: boolean
  block_reason: string | null
  stage_entered_at: string
  created_at: string
  updated_at: string
  project: {
    id: string
    title: string
    client_id: string
    cycle_number: number
    client: {
      id: string
      name: string
    }
  }
  assignee: {
    id: string
    full_name: string
    avatar_url: string | null
  } | null
}

/** Cards grouped by stage key */
export type CardsByStage = Record<string, KanbanCardWithRelations[]>
