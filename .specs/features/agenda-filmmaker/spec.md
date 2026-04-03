# Agenda Filmmaker Specification

## Problem Statement

Filmmakers nao tem visao consolidada de suas captacoes agendadas. Datas, locais e reagendamentos sao gerenciados por mensagem, sem rastreabilidade. O admin nao consegue ver o calendario completo da equipe para identificar conflitos ou filmmakers ociosos.

## Goals

- [ ] Filmmaker ve todas as suas captacoes em calendario visual (mes/semana/dia)
- [ ] Admin ve captacoes de todos os filmmakers em uma unica agenda
- [ ] Reagendamentos sao rastreados com justificativa e limite maximo
- [ ] Captacao e criada a partir do card no pipeline, mantendo rastreabilidade card-captacao

## Out of Scope

| Feature | Reason |
|---------|--------|
| Criacao de captacao direto pela agenda | Evita captacoes orfas; deve vir do pipeline |
| Integracao Google Calendar | v2 — integracao externa |
| Notificacao ao cliente sobre captacao | Feature de Notifications separada |
| Mapa/geolocalizacao | v2 |
| Cancelamento de captacao | v2 — em v1 apenas reagendamento |

---

## User Stories

### P1: Visualizar Calendario de Captacoes - MVP

**User Story**: As a filmmaker, I want to see my scheduled captacoes in a calendar view so that I can plan my shooting schedule.

**Why P1**: Sem visao de calendario, filmmaker depende de mensagens para saber proximas captacoes.

**Acceptance Criteria**:

1. WHEN filmmaker navigates to `/agenda` THEN system SHALL show FullCalendar with month view as default
2. WHEN calendar renders THEN system SHALL show only captacoes of cards assigned to the current filmmaker
3. WHEN admin navigates to `/agenda` THEN system SHALL show captacoes of ALL filmmakers
4. WHEN captacao event is displayed THEN it SHALL show client name, location (if set), and status color (confirmed=success, rescheduled=warning, cancelled=danger)
5. WHEN user clicks view toggle THEN system SHALL switch between month, week, and day views
6. WHEN user navigates between months/weeks THEN system SHALL fetch data for the visible range

**Independent Test**: Login as filmmaker, navigate to `/agenda`, see own captacoes in month view, switch to week view.

---

### P1: Agendar Captacao a partir do Pipeline - MVP

**User Story**: As a filmmaker, I want to schedule a captacao from a pipeline card so that the card progresses and the shoot appears on my calendar.

**Why P1**: Criacao e o ato que inicia o fluxo de captacao.

**Acceptance Criteria**:

1. WHEN card is in stage `marcando_captacao` THEN card detail sheet SHALL show "Agendar Captacao" section
2. WHEN filmmaker fills date/time and optional location and submits THEN system SHALL create a captacao record linked to the card
3. WHEN captacao is created THEN system SHALL move the card to stage `captacao_marcada`
4. WHEN date is in the past THEN system SHALL show validation error
5. WHEN captacao is created THEN it SHALL appear on the filmmaker's calendar immediately

**Independent Test**: Open a card in `marcando_captacao`, fill date/location, submit, verify card moves to `captacao_marcada` and event appears in calendar.

---

### P1: Reagendar Captacao com Justificativa - MVP

**User Story**: As a filmmaker, I want to reschedule a captacao with a mandatory justification so that schedule changes are tracked and limited.

**Why P1**: Reagendamentos frequentes prejudicam o cliente; rastreabilidade e limite sao essenciais.

**Acceptance Criteria**:

1. WHEN filmmaker clicks a captacao event on the calendar THEN system SHALL open a detail popover/dialog with current date, location, status, and reschedule count
2. WHEN filmmaker clicks "Reagendar" THEN system SHALL show form with new date/time and mandatory justification text
3. WHEN form is submitted THEN system SHALL update `scheduled_at`, increment `reschedule_count`, set status to `rescheduled`, and move card to `captacao_remarcada`
4. WHEN `reschedule_count >= MAX_RESCHEDULES` (2) THEN system SHALL disable the reschedule button with message "Limite de reagendamentos atingido"
5. WHEN new date is less than `RESCHEDULE_MIN_HOURS` (48h) from now THEN system SHALL show validation error "Minimo 48h de antecedencia"
6. WHEN captacao has notes from previous reschedules THEN system SHALL display the justification history

**Independent Test**: Click a captacao event, reschedule with justification, verify count increments and card moves. Try a third reschedule, verify it's blocked.

---

### P2: Detalhes da Captacao no Evento

**User Story**: As a filmmaker, I want to see captacao details when clicking a calendar event so that I have all shooting information at hand.

**Why P2**: Convenience — info is available via pipeline too, but inline is faster.

**Acceptance Criteria**:

1. WHEN user clicks a calendar event THEN system SHALL show popover with: client name, project title, date/time, location, status badge, reschedule count
2. WHEN captacao has a location THEN popover SHALL show it with an external link option
3. WHEN user clicks "Ver Card" in popover THEN system SHALL navigate to the pipeline with the card's detail sheet open

**Independent Test**: Click calendar event, verify all details shown, click "Ver Card", verify navigation.

---

### P2: Filtrar por Filmmaker (Admin)

**User Story**: As an admin, I want to filter the calendar by filmmaker so that I can see individual schedules.

**Why P2**: Useful for conflict detection but admin can already see all events.

**Acceptance Criteria**:

1. WHEN admin views agenda THEN system SHALL show a filmmaker filter dropdown
2. WHEN admin selects a filmmaker THEN calendar SHALL show only that filmmaker's captacoes
3. WHEN admin selects "Todos" THEN calendar SHALL show all captacoes
4. WHEN filmmaker views agenda THEN filter SHALL not be visible (always filtered to self)

**Independent Test**: Login as admin, see all events, select specific filmmaker, verify filter works.

---

## Edge Cases

- WHEN filmmaker has no captacoes THEN calendar SHALL show empty state (no events, not an error)
- WHEN two filmmakers have captacoes at the same time THEN admin view SHALL show both events stacked
- WHEN card is moved away from `marcando_captacao` before captacao is created THEN scheduling option disappears
- WHEN captacao is created but card is later moved back (ajustes) THEN existing captacao remains visible
- WHEN FullCalendar navigates to a range with no captacoes THEN no error, just empty calendar

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
|---|---|---|---|
| AGD-01 | P1: Visualizar Calendario | Specify | Pending |
| AGD-02 | P1: Agendar Captacao | Specify | Pending |
| AGD-03 | P1: Reagendar com Justificativa | Specify | Pending |
| AGD-04 | P2: Detalhes no Evento | Specify | Pending |
| AGD-05 | P2: Filtrar por Filmmaker | Specify | Pending |

**Coverage:** 5 total, 0 mapped to tasks, 5 unmapped

---

## Success Criteria

- [ ] Filmmaker abre agenda e ve captacoes do mes em < 3 segundos
- [ ] Captacao agendada aparece no calendario imediatamente
- [ ] Reagendamento rastreado com justificativa e bloqueado apos limite
- [ ] Admin ve todas as captacoes e pode filtrar por filmmaker
- [ ] Zero errors no build gate
