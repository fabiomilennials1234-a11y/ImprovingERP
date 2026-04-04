// ── Enums ──

export type UserRole = 'admin' | 'redator' | 'filmmaker' | 'editor' | 'cliente'

export type PipelineType = 'redator' | 'filmmaker' | 'editor'

export type SlaStatus = 'ok' | 'at_risk' | 'overdue'

export type ApprovalStatus = 'pending' | 'approved' | 'rejected'

export type CaptacaoStatus = 'confirmed' | 'rescheduled' | 'cancelled'

export type WarningLevel = 'first' | 'second' | 'third'

export type ProjectStatus = 'active' | 'completed' | 'cancelled'

// ── Pipeline Stages ──

export type RedatorStage =
  | 'backlog'
  | 'a_fazer'
  | 'fazendo'
  | 'feito'
  | 'aprovacao_gestor'
  | 'aprovacao_cliente'
  | 'ajustes'

export type FilmmakerStage =
  | 'backlog'
  | 'marcando_captacao'
  | 'captacao_marcada'
  | 'captacao_remarcada'
  | 'decupagem'
  | 'subindo_drive'
  | 'pronto_para_edicao'
  | 'aprovacao_gestor'
  | 'ajustes'

export type EditorStage =
  | 'backlog'
  | 'a_fazer'
  | 'fazendo'
  | 'pronto'
  | 'aprovacao_gestor'
  | 'aprovacao_cliente'
  | 'aprovado'
  | 'ajustes'

export type KanbanStage = RedatorStage | FilmmakerStage | EditorStage

// ── JSONB shapes ──

export interface BonusItem {
  description: string
  value: number
}

export interface PenaltyItem {
  description: string
  value: number
}

// ── Row types ──

export interface User {
  id: string
  full_name: string
  email: string
  role: UserRole
  avatar_url: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface Client {
  id: string
  name: string
  contact_email: string | null
  monthly_value: number
  onboarding_meeting_done: boolean
  onboarding_doc_url: string | null
  created_at: string
  updated_at: string
}

export interface Project {
  id: string
  client_id: string
  title: string
  current_stage: string
  current_assignee_role: UserRole
  sla_deadline: string | null
  status: ProjectStatus
  cycle_number: number
  created_at: string
  updated_at: string
}

export interface KanbanCard {
  id: string
  project_id: string
  pipeline_type: PipelineType
  stage: string
  position: number
  assignee_id: string | null
  started_at: string | null
  completed_at: string | null
  sla_deadline: string | null
  sla_status: SlaStatus
  is_blocked: boolean
  block_reason: string | null
  stage_entered_at: string
  created_at: string
  updated_at: string
}

export interface Approval {
  id: string
  card_id: string
  approver_role: 'admin' | 'cliente'
  approver_id: string | null
  status: ApprovalStatus
  feedback: string | null
  created_at: string
}

export interface Feedback {
  id: string
  project_id: string
  client_id: string
  rating: number
  text: string | null
  audio_url: string | null
  created_at: string
}

export interface Captacao {
  id: string
  card_id: string
  scheduled_at: string
  location: string | null
  status: CaptacaoStatus
  reschedule_count: number
  notes: string | null
  created_at: string
  updated_at: string
}

export interface Warning {
  id: string
  user_id: string
  issued_by: string
  level: WarningLevel
  justification: string
  acknowledged_at: string | null
  created_at: string
}

export interface FinancialRecord {
  id: string
  user_id: string
  month: string
  base_value: number
  bonuses: BonusItem[]
  penalties: PenaltyItem[]
  net_total: number
  payment_date: string | null
  created_at: string
  updated_at: string
}

export interface DelayJustification {
  id: string
  card_id: string
  user_id: string
  justification: string
  created_at: string
}

export interface Notification {
  id: string
  user_id: string
  type: string
  title: string
  body: string | null
  data: Record<string, unknown> | null
  read_at: string | null
  created_at: string
}

export interface AuditLog {
  id: string
  actor_id: string
  action: string
  entity_type: string
  entity_id: string
  metadata: Record<string, unknown> | null
  created_at: string
}

// ── Insert types ──

export type UserInsert = Omit<User, 'id' | 'created_at' | 'updated_at'>
export type ClientInsert = Omit<Client, 'id' | 'created_at' | 'updated_at'>
export type ProjectInsert = Omit<Project, 'id' | 'created_at' | 'updated_at'>
export type KanbanCardInsert = Omit<KanbanCard, 'id' | 'created_at' | 'updated_at'>
export type ApprovalInsert = Omit<Approval, 'id' | 'created_at'>
export type FeedbackInsert = Omit<Feedback, 'id' | 'created_at'>
export type CaptacaoInsert = Omit<Captacao, 'id' | 'created_at' | 'updated_at'>
export type WarningInsert = Omit<Warning, 'id' | 'created_at'>
export type FinancialRecordInsert = Omit<
  FinancialRecord,
  'id' | 'net_total' | 'created_at' | 'updated_at'
>
export type DelayJustificationInsert = Omit<DelayJustification, 'id' | 'created_at'>
export type NotificationInsert = Omit<Notification, 'id' | 'created_at'>
export type AuditLogInsert = Omit<AuditLog, 'id' | 'created_at'>

// ── Update types ──

export type UserUpdate = Partial<UserInsert>
export type ClientUpdate = Partial<ClientInsert>
export type ProjectUpdate = Partial<ProjectInsert>
export type KanbanCardUpdate = Partial<KanbanCardInsert>
export type ApprovalUpdate = Partial<ApprovalInsert>
export type FeedbackUpdate = Partial<FeedbackInsert>
export type CaptacaoUpdate = Partial<CaptacaoInsert>
export type WarningUpdate = Partial<WarningInsert>
export type FinancialRecordUpdate = Partial<FinancialRecordInsert>
export type DelayJustificationUpdate = Partial<DelayJustificationInsert>
export type NotificationUpdate = Partial<NotificationInsert>
