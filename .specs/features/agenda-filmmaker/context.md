# Agenda Filmmaker Context

**Gathered:** 2026-04-03
**Spec:** `.specs/features/agenda-filmmaker/spec.md`
**Status:** Ready for design

---

## Feature Boundary

Calendario de captacoes para filmmakers na rota `/agenda`. Visualizacao mes/semana/dia, criacao de captacao a partir do card no pipeline, reagendamento com justificativa e limite.

---

## Implementation Decisions

### Visualizacoes

- Mes, semana e dia (todas disponíveis via toggle)
- Default: mes (overview)
- FullCalendar ja instalado com daygrid, timegrid, interaction plugins

### Acesso

- Filmmaker ve apenas suas proprias captacoes (filtrado por assignee_id do card)
- Admin ve todas as captacoes de todos os filmmakers
- Apenas filmmaker e admin podem acessar a rota

### Criacao de captacao

- Acontece APENAS a partir do card no pipeline filmmaker, no stage `marcando_captacao`
- Nao ha criacao direta pela agenda (evita captacoes orfas sem card associado)
- Ao criar captacao, o card avanca para `captacao_marcada`

### Reagendamento

- Trocar data + justificativa obrigatoria (campo texto)
- Incrementa `reschedule_count` na captacao
- Respeita limite `MAX_RESCHEDULES` (2) de `src/shared/lib/constants.ts`
- Ao reagendar, card volta para `captacao_remarcada`
- Reagendamento minimo `RESCHEDULE_MIN_HOURS` (48h) no futuro

---

## Specific References

- FullCalendar: `@fullcalendar/react`, `@fullcalendar/daygrid`, `@fullcalendar/timegrid`, `@fullcalendar/interaction`
- Captacoes table: `supabase/migrations/00001_initial_schema.sql` lines 167-184
- Pipeline config: filmmaker stages incluem `marcando_captacao`, `captacao_marcada`, `captacao_remarcada`
- Constants: `MAX_RESCHEDULES = 2`, `RESCHEDULE_MIN_HOURS = 48`
- Dark-first: FullCalendar precisa de custom CSS para o design system

---

## Deferred Ideas

- Notificacao automatica ao cliente quando captacao e marcada
- Integracao com Google Calendar
- Recorrencia automatica de captacoes mensais
- Mapa com localizacao da captacao
