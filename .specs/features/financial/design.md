# Financial Design

**Spec**: `.specs/features/financial/spec.md`
**Status**: Draft

---

## Architecture Overview

```
FinancialPage (/financial)
├── Admin view:
│   ├── CollaboratorSelector        → Radix Select
│   ├── useFinancialRecords(userId) → query
│   ├── FinancialRecordCard (expand/collapse per month)
│   └── CreateEditRecordDialog      → create/edit mutation
├── Collaborator view:
│   ├── useFinancialRecords(self)   → query (own records only, RLS)
│   └── FinancialRecordCard (read-only, no edit)
└── Supabase: financial_records table, net_total auto-calculated by trigger
```

---

## File Map

| File | Responsibility |
|------|---------------|
| `src/features/financial/types.ts` | FinancialRecordRow type |
| `src/features/financial/hooks/use-financial-records.ts` | Query records for a user |
| `src/features/financial/hooks/use-create-record.ts` | Create mutation |
| `src/features/financial/hooks/use-update-record.ts` | Update mutation |
| `src/features/financial/hooks/use-collaborators.ts` | Admin: list staff users |
| `src/features/financial/components/financial-record-card.tsx` | Expand/collapse month card |
| `src/features/financial/components/create-edit-record-dialog.tsx` | Dialog with dynamic bonus/penalty lists |
| `src/features/financial/components/collaborator-selector.tsx` | Admin user picker |
| `src/features/financial/financial-page.tsx` | Page shell |

### Modified
| `src/app/router.tsx` | Replace PageShell at /financial |
