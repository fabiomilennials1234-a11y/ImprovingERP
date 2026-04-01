import type { PipelineType, UserRole } from '@/shared/types'

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Admin',
  redator: 'Redator',
  filmmaker: 'Filmmaker',
  editor: 'Editor',
  cliente: 'Cliente',
}

export const PIPELINE_LABELS: Record<PipelineType, string> = {
  redator: 'Redator',
  filmmaker: 'Filmmaker',
  editor: 'Editor',
}

export const REDATOR_STAGES = [
  'backlog',
  'a_fazer',
  'fazendo',
  'feito',
  'aprovado_gestor',
  'ajustes',
] as const

export const FILMMAKER_STAGES = [
  'backlog',
  'marcando_captacao',
  'captacao_marcada',
  'captacao_remarcada',
  'decupagem',
  'subindo_drive',
  'pronto_para_edicao',
] as const

export const EDITOR_STAGES = [
  'backlog',
  'a_fazer',
  'fazendo',
  'pronto',
  'ajustes',
  'aprovado',
] as const

export const STAGE_LABELS: Record<string, string> = {
  backlog: 'Backlog',
  a_fazer: 'A Fazer',
  fazendo: 'Fazendo',
  feito: 'Feito',
  aprovado_gestor: 'Aprovado Gestor',
  ajustes: 'Ajustes',
  marcando_captacao: 'Marcando Captação',
  captacao_marcada: 'Captação Marcada',
  captacao_remarcada: 'Captação Remarcada',
  decupagem: 'Decupagem',
  subindo_drive: 'Subindo Drive',
  pronto_para_edicao: 'Pronto p/ Edição',
  pronto: 'Pronto',
  aprovado: 'Aprovado',
}

export const SLA_DAYS: Record<PipelineType, number> = {
  redator: 10,
  filmmaker: 0, // calculated from captação date
  editor: 7,
}

export const MAX_RESCHEDULES = 2
export const RESCHEDULE_MIN_HOURS = 48
export const SLA_AT_RISK_THRESHOLD = 0.2
