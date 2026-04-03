-- ============================================================================
-- Improving — Initial Schema
-- ============================================================================

-- ── Enums ──

create type user_role as enum ('admin', 'redator', 'filmmaker', 'editor', 'cliente');
create type pipeline_type as enum ('redator', 'filmmaker', 'editor');
create type card_sla_status as enum ('ok', 'at_risk', 'overdue');
create type approval_status as enum ('pending', 'approved', 'rejected');
create type captacao_status as enum ('confirmed', 'rescheduled', 'cancelled');
create type warning_level as enum ('first', 'second', 'third');
create type project_status as enum ('active', 'completed', 'cancelled');

-- ── Updated-at trigger function ──

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================================
-- TABLES
-- ============================================================================

-- ── Users ──

create table public.users (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text not null,
  email       text not null unique,
  role        user_role not null default 'cliente',
  avatar_url  text,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create trigger users_updated_at
  before update on public.users
  for each row execute function public.set_updated_at();

-- ── Helper functions (depend on users table) ──

create or replace function public.app_user_role()
returns user_role
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.users where id = auth.uid()
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.app_user_role() = 'admin'
$$;

-- ── Clients ──

create table public.clients (
  id                      uuid primary key default gen_random_uuid(),
  name                    text not null,
  contact_email           text,
  onboarding_meeting_done boolean not null default false,
  onboarding_doc_url      text,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);

create trigger clients_updated_at
  before update on public.clients
  for each row execute function public.set_updated_at();

-- ── Projects ──

create table public.projects (
  id                    uuid primary key default gen_random_uuid(),
  client_id             uuid not null references public.clients(id) on delete cascade,
  title                 text not null,
  current_stage         text not null default 'backlog',
  current_assignee_role user_role not null default 'redator',
  sla_deadline          timestamptz,
  status                project_status not null default 'active',
  cycle_number          integer not null default 1,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

create index idx_projects_client on public.projects(client_id);
create index idx_projects_status on public.projects(status);

create trigger projects_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

-- ── Kanban Cards ──

create table public.kanban_cards (
  id            uuid primary key default gen_random_uuid(),
  project_id    uuid not null references public.projects(id) on delete cascade,
  pipeline_type pipeline_type not null,
  stage         text not null default 'backlog',
  position      integer not null default 0,
  assignee_id   uuid references public.users(id) on delete set null,
  started_at    timestamptz,
  completed_at  timestamptz,
  sla_deadline  timestamptz,
  sla_status    card_sla_status not null default 'ok',
  is_blocked    boolean not null default false,
  block_reason  text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index idx_cards_pipeline_stage on public.kanban_cards(pipeline_type, stage);
create index idx_cards_assignee on public.kanban_cards(assignee_id);
create index idx_cards_project on public.kanban_cards(project_id);
create index idx_cards_sla on public.kanban_cards(sla_status);

create trigger kanban_cards_updated_at
  before update on public.kanban_cards
  for each row execute function public.set_updated_at();

-- ── Approvals ──

create table public.approvals (
  id            uuid primary key default gen_random_uuid(),
  card_id       uuid not null references public.kanban_cards(id) on delete cascade,
  approver_role user_role not null check (approver_role in ('admin', 'cliente')),
  approver_id   uuid references public.users(id) on delete set null,
  status        approval_status not null default 'pending',
  feedback      text,
  created_at    timestamptz not null default now()
);

create index idx_approvals_card on public.approvals(card_id);
create index idx_approvals_status on public.approvals(status);

-- ── Feedbacks ──

create table public.feedbacks (
  id         uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  client_id  uuid not null references public.clients(id) on delete cascade,
  rating     integer not null check (rating >= 1 and rating <= 5),
  text       text,
  audio_url  text,
  created_at timestamptz not null default now()
);

create index idx_feedbacks_project on public.feedbacks(project_id);

-- ── Captações ──

create table public.captacoes (
  id               uuid primary key default gen_random_uuid(),
  card_id          uuid not null references public.kanban_cards(id) on delete cascade,
  scheduled_at     timestamptz not null,
  location         text,
  status           captacao_status not null default 'confirmed',
  reschedule_count integer not null default 0,
  notes            text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index idx_captacoes_card on public.captacoes(card_id);
create index idx_captacoes_date on public.captacoes(scheduled_at);

create trigger captacoes_updated_at
  before update on public.captacoes
  for each row execute function public.set_updated_at();

-- ── Warnings (Advertências) ──

create table public.warnings (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.users(id) on delete cascade,
  issued_by       uuid not null references public.users(id) on delete cascade,
  level           warning_level not null,
  justification   text not null,
  acknowledged_at timestamptz,
  created_at      timestamptz not null default now()
);

create index idx_warnings_user on public.warnings(user_id);

-- ── Financial Records ──

create table public.financial_records (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.users(id) on delete cascade,
  month        date not null,
  base_value   numeric(10,2) not null,
  bonuses      jsonb not null default '[]'::jsonb,
  penalties    jsonb not null default '[]'::jsonb,
  net_total    numeric(10,2) not null default 0,
  payment_date date,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create unique index idx_financial_user_month on public.financial_records(user_id, month);

create trigger financial_records_updated_at
  before update on public.financial_records
  for each row execute function public.set_updated_at();

-- Auto-calculate net_total from base_value + bonuses - penalties
create or replace function public.calc_financial_net_total()
returns trigger
language plpgsql
as $$
declare
  bonus_sum  numeric(10,2);
  penalty_sum numeric(10,2);
begin
  select coalesce(sum((item->>'value')::numeric), 0)
    into bonus_sum
    from jsonb_array_elements(new.bonuses) as item;

  select coalesce(sum((item->>'value')::numeric), 0)
    into penalty_sum
    from jsonb_array_elements(new.penalties) as item;

  new.net_total = new.base_value + bonus_sum - penalty_sum;
  return new;
end;
$$;

create trigger financial_calc_net
  before insert or update on public.financial_records
  for each row execute function public.calc_financial_net_total();

-- ── Delay Justifications ──

create table public.delay_justifications (
  id            uuid primary key default gen_random_uuid(),
  card_id       uuid not null references public.kanban_cards(id) on delete cascade,
  user_id       uuid not null references public.users(id) on delete cascade,
  justification text not null,
  created_at    timestamptz not null default now()
);

create index idx_delay_card on public.delay_justifications(card_id);

-- ── Notifications ──

create table public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.users(id) on delete cascade,
  type       text not null,
  title      text not null,
  body       text,
  data       jsonb,
  read_at    timestamptz,
  created_at timestamptz not null default now()
);

create index idx_notifications_user_unread on public.notifications(user_id, read_at)
  where read_at is null;

-- ── Audit Log ──

create table public.audit_log (
  id          uuid primary key default gen_random_uuid(),
  actor_id    uuid references public.users(id) on delete set null,
  action      text not null,
  entity_type text not null,
  entity_id   uuid not null,
  metadata    jsonb,
  created_at  timestamptz not null default now()
);

create index idx_audit_entity on public.audit_log(entity_type, entity_id);
create index idx_audit_actor on public.audit_log(actor_id);

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================

alter table public.users enable row level security;
alter table public.clients enable row level security;
alter table public.projects enable row level security;
alter table public.kanban_cards enable row level security;
alter table public.approvals enable row level security;
alter table public.feedbacks enable row level security;
alter table public.captacoes enable row level security;
alter table public.warnings enable row level security;
alter table public.financial_records enable row level security;
alter table public.delay_justifications enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_log enable row level security;

-- ── Users RLS ──

create policy "users_select_authenticated"
  on public.users for select
  to authenticated
  using (true);

create policy "users_update_own"
  on public.users for update
  to authenticated
  using (id = auth.uid());

create policy "users_admin_all"
  on public.users for all
  to authenticated
  using (public.is_admin());

-- ── Clients RLS ──

create policy "clients_admin_all"
  on public.clients for all
  to authenticated
  using (public.is_admin());

create policy "clients_select_staff"
  on public.clients for select
  to authenticated
  using (public.app_user_role() in ('redator', 'filmmaker', 'editor'));

create policy "clients_select_own"
  on public.clients for select
  to authenticated
  using (contact_email = (select email from public.users where id = auth.uid()));

-- ── Projects RLS ──

create policy "projects_admin_all"
  on public.projects for all
  to authenticated
  using (public.is_admin());

create policy "projects_select_assigned"
  on public.projects for select
  to authenticated
  using (
    exists (
      select 1 from public.kanban_cards
      where kanban_cards.project_id = projects.id
        and kanban_cards.assignee_id = auth.uid()
    )
  );

create policy "projects_select_client"
  on public.projects for select
  to authenticated
  using (
    public.app_user_role() = 'cliente'
    and client_id in (
      select c.id from public.clients c
      where c.contact_email = (select email from public.users where id = auth.uid())
    )
  );

-- ── Kanban Cards RLS ──

create policy "cards_admin_all"
  on public.kanban_cards for all
  to authenticated
  using (public.is_admin());

create policy "cards_select_own_pipeline"
  on public.kanban_cards for select
  to authenticated
  using (pipeline_type::text = public.app_user_role()::text);

create policy "cards_update_assigned"
  on public.kanban_cards for update
  to authenticated
  using (assignee_id = auth.uid());

-- ── Approvals RLS ──

create policy "approvals_admin_all"
  on public.approvals for all
  to authenticated
  using (public.is_admin());

create policy "approvals_select_own"
  on public.approvals for select
  to authenticated
  using (approver_id = auth.uid());

create policy "approvals_update_own"
  on public.approvals for update
  to authenticated
  using (approver_id = auth.uid());

create policy "approvals_select_card_assignee"
  on public.approvals for select
  to authenticated
  using (
    exists (
      select 1 from public.kanban_cards
      where kanban_cards.id = approvals.card_id
        and kanban_cards.assignee_id = auth.uid()
    )
  );

create policy "approvals_client_select"
  on public.approvals for select
  to authenticated
  using (
    public.app_user_role() = 'cliente'
    and approver_role = 'cliente'
  );

create policy "approvals_client_update"
  on public.approvals for update
  to authenticated
  using (
    public.app_user_role() = 'cliente'
    and approver_role = 'cliente'
    and approver_id = auth.uid()
  );

-- ── Feedbacks RLS ──

create policy "feedbacks_admin_select"
  on public.feedbacks for select
  to authenticated
  using (public.is_admin());

create policy "feedbacks_client_insert"
  on public.feedbacks for insert
  to authenticated
  with check (
    public.app_user_role() = 'cliente'
    and client_id in (
      select c.id from public.clients c
      where c.contact_email = (select email from public.users where id = auth.uid())
    )
  );

create policy "feedbacks_client_select"
  on public.feedbacks for select
  to authenticated
  using (
    public.app_user_role() = 'cliente'
    and client_id in (
      select c.id from public.clients c
      where c.contact_email = (select email from public.users where id = auth.uid())
    )
  );

-- ── Captações RLS ──

create policy "captacoes_admin_all"
  on public.captacoes for all
  to authenticated
  using (public.is_admin());

create policy "captacoes_filmmaker_all"
  on public.captacoes for all
  to authenticated
  using (public.app_user_role() = 'filmmaker');

create policy "captacoes_client_select"
  on public.captacoes for select
  to authenticated
  using (
    public.app_user_role() = 'cliente'
    and exists (
      select 1
      from public.kanban_cards kc
      join public.projects p on p.id = kc.project_id
      join public.clients c on c.id = p.client_id
      where kc.id = captacoes.card_id
        and c.contact_email = (select email from public.users where id = auth.uid())
    )
  );

-- ── Warnings RLS ──

create policy "warnings_admin_all"
  on public.warnings for all
  to authenticated
  using (public.is_admin());

create policy "warnings_select_own"
  on public.warnings for select
  to authenticated
  using (user_id = auth.uid());

create policy "warnings_ack_own"
  on public.warnings for update
  to authenticated
  using (user_id = auth.uid());

-- ── Financial Records RLS ──

create policy "financial_admin_all"
  on public.financial_records for all
  to authenticated
  using (public.is_admin());

create policy "financial_select_own"
  on public.financial_records for select
  to authenticated
  using (user_id = auth.uid());

-- ── Delay Justifications RLS ──

create policy "delay_admin_select"
  on public.delay_justifications for select
  to authenticated
  using (public.is_admin());

create policy "delay_insert_own"
  on public.delay_justifications for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "delay_select_own"
  on public.delay_justifications for select
  to authenticated
  using (user_id = auth.uid());

-- ── Notifications RLS ──

create policy "notifications_select_own"
  on public.notifications for select
  to authenticated
  using (user_id = auth.uid());

create policy "notifications_update_own"
  on public.notifications for update
  to authenticated
  using (user_id = auth.uid());

-- ── Audit Log RLS ──

create policy "audit_admin_select"
  on public.audit_log for select
  to authenticated
  using (public.is_admin());

-- ============================================================================
-- REALTIME
-- ============================================================================

alter publication supabase_realtime add table public.kanban_cards;
alter publication supabase_realtime add table public.notifications;
alter publication supabase_realtime add table public.approvals;
