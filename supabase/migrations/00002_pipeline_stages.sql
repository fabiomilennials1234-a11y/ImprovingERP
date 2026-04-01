-- ============================================================================
-- Improving — Pipeline Stages Update
-- ============================================================================
-- Adds stage_entered_at for per-stage SLA tracking.
--
-- NOTE: The stage column on kanban_cards is `text` (not a Postgres enum type),
-- so no ALTER TYPE statements are needed. Stage values are enforced at the
-- application layer via TypeScript types.

-- ── Add stage_entered_at to kanban_cards ──
alter table public.kanban_cards
  add column if not exists stage_entered_at timestamptz not null default now();

-- ── Trigger to reset stage_entered_at on stage change ──
create or replace function public.reset_stage_entered_at()
returns trigger
language plpgsql
as $$
begin
  if new.stage is distinct from old.stage then
    new.stage_entered_at = now();
  end if;
  return new;
end;
$$;

create trigger kanban_cards_stage_entered_at
  before update on public.kanban_cards
  for each row execute function public.reset_stage_entered_at();
