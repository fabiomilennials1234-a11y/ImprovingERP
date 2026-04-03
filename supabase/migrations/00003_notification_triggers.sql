-- ============================================================================
-- Improving — Notification Triggers
-- ============================================================================
-- Auto-generate notifications on card/approval events.
-- All trigger functions use SECURITY DEFINER to bypass RLS for inserting
-- notifications, and set search_path = '' to prevent search-path hijacking.
-- ============================================================================

-- ── Helper: stage key → human-readable label ──
-- Centralised mapping so notification bodies read naturally in Portuguese.

create or replace function public.stage_display_label(p_stage text)
returns text
language sql
immutable
as $$
  select case p_stage
    when 'backlog'             then 'Backlog'
    when 'a_fazer'             then 'A Fazer'
    when 'fazendo'             then 'Fazendo'
    when 'feito'               then 'Feito'
    when 'aprovacao_gestor'    then 'Aprovação Gestor'
    when 'aprovacao_cliente'   then 'Aprovação Cliente'
    when 'aprovado'            then 'Aprovado'
    when 'ajustes'             then 'Ajustes'
    when 'marcando_captacao'   then 'Marcando Captação'
    when 'captacao_marcada'    then 'Captação Marcada'
    when 'captacao_remarcada'  then 'Captação Remarcada'
    when 'decupagem'           then 'Decupagem'
    when 'subindo_drive'       then 'Subindo Drive'
    when 'pronto_para_edicao'  then 'Pronto p/ Edição'
    when 'pronto'              then 'Pronto'
    else initcap(replace(p_stage, '_', ' '))
  end
$$;


-- ============================================================================
-- 1. SLA Status Change → Notify assignee (at_risk) or assignee + admins (overdue)
-- ============================================================================

create or replace function public.notify_on_sla_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_project_title text;
  v_client_name   text;
  v_data          jsonb;
begin
  -- Only fire when sla_status actually changed
  if new.sla_status is not distinct from old.sla_status then
    return new;
  end if;

  -- Fetch project + client context
  select p.title, c.name
    into v_project_title, v_client_name
    from public.projects p
    join public.clients  c on c.id = p.client_id
   where p.id = new.project_id;

  -- Build shared data payload
  v_data := jsonb_build_object(
    'card_id',       new.id,
    'project_title', v_project_title,
    'client_name',   v_client_name,
    'pipeline_type', new.pipeline_type,
    'stage',         new.stage
  );

  -- ── at_risk: notify assignee only ──
  if new.sla_status = 'at_risk' then
    if new.assignee_id is not null then
      insert into public.notifications (user_id, type, title, body, data)
      values (
        new.assignee_id,
        'sla_at_risk',
        'SLA em risco',
        v_project_title || ' (' || v_client_name || ') está próximo do prazo',
        v_data
      );
    end if;

  -- ── overdue: notify assignee + all active admins (no duplicates) ──
  elsif new.sla_status = 'overdue' then
    if new.assignee_id is not null then
      insert into public.notifications (user_id, type, title, body, data)
      values (
        new.assignee_id,
        'sla_overdue',
        'SLA atrasado',
        v_project_title || ' (' || v_client_name || ') passou do prazo',
        v_data
      );
    end if;

    -- All active admins (skip assignee to avoid double-notification)
    insert into public.notifications (user_id, type, title, body, data)
    select
      u.id,
      'sla_overdue',
      'SLA atrasado',
      v_project_title || ' (' || v_client_name || ') passou do prazo',
      v_data
    from public.users u
    where u.role = 'admin'
      and u.is_active = true
      and u.id is distinct from new.assignee_id;
  end if;

  return new;
end;
$$;

create trigger trg_kanban_cards_sla_change
  after update on public.kanban_cards
  for each row execute function public.notify_on_sla_change();


-- ============================================================================
-- 2. Card Stage Change → Notify assignee (card_moved)
-- ============================================================================

create or replace function public.notify_on_card_move()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_project_title text;
  v_client_name   text;
  v_stage_label   text;
begin
  -- Only fire when stage actually changed
  if new.stage is not distinct from old.stage then
    return new;
  end if;

  -- Skip if no assignee
  if new.assignee_id is null then
    return new;
  end if;

  -- Fetch project + client context
  select p.title, c.name
    into v_project_title, v_client_name
    from public.projects p
    join public.clients  c on c.id = p.client_id
   where p.id = new.project_id;

  v_stage_label := public.stage_display_label(new.stage);

  insert into public.notifications (user_id, type, title, body, data)
  values (
    new.assignee_id,
    'card_moved',
    'Card movido',
    v_project_title || ' (' || v_client_name || ') movido para ' || v_stage_label,
    jsonb_build_object(
      'card_id',       new.id,
      'project_title', v_project_title,
      'client_name',   v_client_name,
      'pipeline_type', new.pipeline_type,
      'stage',         new.stage
    )
  );

  return new;
end;
$$;

create trigger trg_kanban_cards_stage_change
  after update on public.kanban_cards
  for each row execute function public.notify_on_card_move();


-- ============================================================================
-- 3. Approval Created → Notify approver (approval_pending)
-- ============================================================================

create or replace function public.notify_on_approval_created()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_project_title text;
  v_client_name   text;
  v_card          record;
begin
  -- Skip if no approver assigned
  if new.approver_id is null then
    return new;
  end if;

  -- Fetch card, project, and client info
  select kc.id            as card_id,
         kc.pipeline_type,
         kc.stage,
         p.title          as project_title,
         c.name           as client_name
    into v_card
    from public.kanban_cards kc
    join public.projects     p on p.id = kc.project_id
    join public.clients      c on c.id = p.client_id
   where kc.id = new.card_id;

  insert into public.notifications (user_id, type, title, body, data)
  values (
    new.approver_id,
    'approval_pending',
    'Aprovação pendente',
    v_card.project_title || ' (' || v_card.client_name || ') aguarda sua aprovação',
    jsonb_build_object(
      'card_id',       v_card.card_id,
      'project_title', v_card.project_title,
      'client_name',   v_card.client_name,
      'pipeline_type', v_card.pipeline_type,
      'stage',         v_card.stage
    )
  );

  return new;
end;
$$;

create trigger trg_approvals_created
  after insert on public.approvals
  for each row execute function public.notify_on_approval_created();


-- ============================================================================
-- 4. Approval Status Change → Notify card assignee (approved / rejected)
-- ============================================================================

create or replace function public.notify_on_approval_status_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_card              record;
  v_notification_type text;
  v_title             text;
  v_body              text;
begin
  -- Only fire when status actually changed
  if new.status is not distinct from old.status then
    return new;
  end if;

  -- Only handle transitions to approved or rejected
  if new.status not in ('approved', 'rejected') then
    return new;
  end if;

  -- Fetch card, project, and client info
  select kc.id            as card_id,
         kc.pipeline_type,
         kc.stage,
         kc.assignee_id,
         p.title          as project_title,
         c.name           as client_name
    into v_card
    from public.kanban_cards kc
    join public.projects     p on p.id = kc.project_id
    join public.clients      c on c.id = p.client_id
   where kc.id = new.card_id;

  -- Skip if no card assignee to notify
  if v_card.assignee_id is null then
    return new;
  end if;

  -- Don't notify the approver themselves if they are also the assignee
  if v_card.assignee_id = new.approver_id then
    return new;
  end if;

  if new.status = 'approved' then
    v_notification_type := 'approval_approved';
    v_title := 'Aprovado';
    v_body  := v_card.project_title || ' (' || v_card.client_name || ') foi aprovado';
  else
    v_notification_type := 'approval_rejected';
    v_title := 'Rejeitado';
    v_body  := v_card.project_title || ' (' || v_card.client_name || ') foi rejeitado';
  end if;

  insert into public.notifications (user_id, type, title, body, data)
  values (
    v_card.assignee_id,
    v_notification_type,
    v_title,
    v_body,
    jsonb_build_object(
      'card_id',       v_card.card_id,
      'project_title', v_card.project_title,
      'client_name',   v_card.client_name,
      'pipeline_type', v_card.pipeline_type,
      'stage',         v_card.stage
    )
  );

  return new;
end;
$$;

create trigger trg_approvals_status_change
  after update on public.approvals
  for each row execute function public.notify_on_approval_status_change();


-- ============================================================================
-- Captação Reminder
-- ============================================================================
-- DEFERRED: Requires pg_cron for scheduled execution (out of P1 scope).
-- Future implementation: cron job to query captacoes where
-- scheduled_at - interval '24 hours' <= now() and reminder not yet sent,
-- then insert notifications for the filmmaker assignee.
-- ============================================================================
