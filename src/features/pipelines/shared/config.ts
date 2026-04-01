import type { PipelineType } from '@/shared/types'
import type { PipelineConfig, StageConfig } from './types'

const REDATOR_AJUSTES: StageConfig = {
  key: 'ajustes',
  label: 'Ajustes',
  slaHours: 24,
}

const REDATOR_CONFIG: PipelineConfig = {
  type: 'redator',
  label: 'Redator',
  stages: [
    { key: 'backlog', label: 'Backlog', slaHours: 0 },
    { key: 'a_fazer', label: 'A Fazer', slaHours: 48 },
    { key: 'fazendo', label: 'Fazendo', slaHours: 72 },
    {
      key: 'feito',
      label: 'Feito',
      slaHours: 24,
      approval: { role: 'admin', onReject: 'ajustes' },
    },
    {
      key: 'aprovacao_gestor',
      label: 'Aprovação Cliente',
      slaHours: 48,
      approval: { role: 'cliente', onReject: 'ajustes' },
    },
    {
      key: 'aprovacao_cliente',
      label: 'Aprovado',
      slaHours: 0,
      autoTransition: { toPipeline: 'filmmaker', toStage: 'backlog' },
    },
  ],
  ajustesStage: REDATOR_AJUSTES,
}

const FILMMAKER_AJUSTES: StageConfig = {
  key: 'ajustes',
  label: 'Ajustes',
  slaHours: 24,
}

const FILMMAKER_CONFIG: PipelineConfig = {
  type: 'filmmaker',
  label: 'Filmmaker',
  stages: [
    { key: 'backlog', label: 'Backlog', slaHours: 0 },
    { key: 'marcando_captacao', label: 'Marcando Captação', slaHours: 48 },
    { key: 'captacao_marcada', label: 'Captação Marcada', slaHours: 0 },
    { key: 'captacao_remarcada', label: 'Captação Remarcada', slaHours: 48 },
    { key: 'decupagem', label: 'Decupagem', slaHours: 24 },
    { key: 'subindo_drive', label: 'Subindo Drive', slaHours: 12 },
    { key: 'pronto_para_edicao', label: 'Pronto p/ Edição', slaHours: 24, approval: { role: 'admin', onReject: 'ajustes' } },
    {
      key: 'aprovacao_gestor',
      label: 'Aprovado',
      slaHours: 0,
      autoTransition: { toPipeline: 'editor', toStage: 'backlog' },
    },
  ],
  ajustesStage: FILMMAKER_AJUSTES,
}

const EDITOR_AJUSTES: StageConfig = {
  key: 'ajustes',
  label: 'Ajustes',
  slaHours: 24,
}

const EDITOR_CONFIG: PipelineConfig = {
  type: 'editor',
  label: 'Editor',
  stages: [
    { key: 'backlog', label: 'Backlog', slaHours: 0 },
    { key: 'a_fazer', label: 'A Fazer', slaHours: 48 },
    { key: 'fazendo', label: 'Fazendo', slaHours: 72 },
    {
      key: 'pronto',
      label: 'Pronto',
      slaHours: 24,
      approval: { role: 'admin', onReject: 'ajustes' },
    },
    {
      key: 'aprovacao_gestor',
      label: 'Aprovação Cliente',
      slaHours: 48,
      approval: { role: 'cliente', onReject: 'ajustes' },
    },
    {
      key: 'aprovacao_cliente',
      label: 'Aprovado Cliente',
      slaHours: 0,
    },
    {
      key: 'aprovado',
      label: 'Aprovado',
      slaHours: 0,
      isTerminal: true,
    },
  ],
  ajustesStage: EDITOR_AJUSTES,
}

export const PIPELINE_CONFIGS: Record<PipelineType, PipelineConfig> = {
  redator: REDATOR_CONFIG,
  filmmaker: FILMMAKER_CONFIG,
  editor: EDITOR_CONFIG,
}

/** Get all visible columns for a pipeline (stages + ajustes) */
export function getPipelineColumns(pipeline: PipelineType): StageConfig[] {
  const config = PIPELINE_CONFIGS[pipeline]
  return [...config.stages, config.ajustesStage]
}

/** Find the stage config for a given pipeline and stage key */
export function getStageConfig(pipeline: PipelineType, stageKey: string): StageConfig | undefined {
  const config = PIPELINE_CONFIGS[pipeline]
  if (stageKey === 'ajustes') return config.ajustesStage
  return config.stages.find((s) => s.key === stageKey)
}

/** Get the delivery stage that ajustes returns to (the stage before the first approval) */
export function getAjustesReturnStage(pipeline: PipelineType): string {
  const config = PIPELINE_CONFIGS[pipeline]
  const firstApprovalIndex = config.stages.findIndex((s) => s.approval)
  if (firstApprovalIndex === -1) return config.stages[0]?.key ?? 'backlog'
  return config.stages[firstApprovalIndex]?.key ?? 'backlog'
}
