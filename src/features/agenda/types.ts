import type { CaptacaoStatus, PipelineType } from '@/shared/types'

/**
 * Captacao record with joined card, project, client, and assignee data.
 * Represents the full shape returned by the Supabase query with nested selects.
 */
export interface CaptacaoWithRelations {
  id: string
  card_id: string
  scheduled_at: string
  location: string | null
  status: CaptacaoStatus
  reschedule_count: number
  notes: string | null
  created_at: string
  updated_at: string
  card: {
    id: string
    pipeline_type: PipelineType
    assignee_id: string | null
    project: {
      id: string
      title: string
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
}
