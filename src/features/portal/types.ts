import type { ApprovalStatus, PipelineType } from '@/shared/types'

export interface ApprovalWithCard {
  id: string
  card_id: string
  approver_role: string
  approver_id: string | null
  status: ApprovalStatus
  feedback: string | null
  created_at: string
  card: {
    id: string
    pipeline_type: PipelineType
    stage: string
    project: {
      id: string
      title: string
      client: { id: string; name: string }
    }
  }
}
