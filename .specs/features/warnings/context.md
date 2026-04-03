# Warnings Context

**Gathered:** 2026-04-03
**Spec:** `.specs/features/warnings/spec.md`
**Status:** Ready for design

---

## Feature Boundary

Sistema de advertencias (1a, 2a, 3a) emitidas pelo admin para colaboradores, com acuse de recebimento e historico.

---

## Implementation Decisions

### Emissao

- Admin emite direto do perfil do colaborador (nao pagina dedicada)
- Dialog de emissao acessado pela lista de colaboradores ou header badge
- Campos: colaborador (pre-selecionado), nivel (1a/2a/3a auto), justificativa

### Visualizacao do colaborador

- Notificacao avisa quando nova advertencia e emitida
- Pagina /warnings lista historico completo das proprias advertencias
- Badge no header com contagem de advertencias nao confirmadas

### Consequencia da 3a advertencia

- Apenas visual: badge vermelho no header, indicador no perfil do colaborador
- Nao bloqueia acoes do colaborador

### Acuse de recebimento

- Botao simples "Li e estou ciente"
- Seta acknowledged_at na advertencia
- Desaparece do badge de pendentes

---

## Specific References

- Tabela warnings ja existe: id, user_id, issued_by, level (first/second/third), justification, acknowledged_at, created_at
- RLS: admin full access, user select/update own
- WarningBadge placeholder em app-layout.tsx (retorna null)
- WarningLevel type: 'first' | 'second' | 'third'
- Rota /warnings ja existe como PageShell

---

## Deferred Ideas

- Relatorio de advertencias exportavel
- Workflow de contestacao (colaborador contesta, admin revisa)
- Advertencias com prazo de expiracao
- Integracao com sistema financeiro (penalidade automatica)
