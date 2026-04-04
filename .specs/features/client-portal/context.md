# Client Portal Context

**Gathered:** 2026-04-03
**Spec:** `.specs/features/client-portal/spec.md`
**Status:** Ready for design

---

## Feature Boundary

Portal read-only para clientes na rota `/portal` com aprovacoes pendentes, historico de aprovacoes/feedbacks, e submissao de feedback.

---

## Implementation Decisions

### O que o cliente ve

- Aprovacoes pendentes (cards aguardando aprovacao do cliente) — foco principal
- Historico de aprovacoes passadas (aprovadas/rejeitadas)
- Historico de feedbacks submetidos
- NAO ve status geral dos projetos ou stages — so ve o que precisa aprovar

### Feedback

- Rating (1-5 estrelas) + texto opcional
- Sem upload de audio (out of scope v1)
- Vinculado ao projeto (project_id + client_id)

### Aprovacao pelo portal

- Cliente aprova/rejeita direto pelo portal
- Reutiliza o fluxo existente: useApproveCard / useRejectCard + useAutoTransition
- Feedback de rejeicao obrigatorio (campo texto)

---

## Specific References

- Rota /portal ja existe como PageShell com role 'cliente'
- Tabela approvals: card_id, approver_role, approver_id, status, feedback
- Tabela feedbacks: project_id, client_id, rating, text
- RLS: cliente ve approvals onde approver_role='cliente', feedbacks do proprio client_id
- Hooks existentes: useApproveCard, useRejectCard, useAutoTransition

---

## Deferred Ideas

- Upload de audio para feedback
- Visao de status dos projetos (timeline completa)
- Chat direto com o time
- Download de assets/entregas
