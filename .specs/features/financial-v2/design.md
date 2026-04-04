# Financial v2 Design

**Spec**: `.specs/features/financial-v2/spec.md`
**Status**: Draft

---

## Architecture Overview

```
FinancialPage (/financial — admin only)
├── MonthSelector (navigate months)
├── MonthlySummaryCard (receita vs despesa vs saldo)
│   └── Expand → MonthBreakdown
│       ├── RevenueSection (clients auto + overrides)
│       ├── FixedExpensesSection
│       └── PontualEntriesSection
├── FixedExpenseDialog (create/edit)
├── PontualEntryDialog (create)
├── CategorySelector (predefined + custom)
└── Hooks
    ├── useFinancialSummary(month)  → computed from 3 sources
    ├── useFixedExpenses()          → CRUD
    ├── usePontualEntries(month)    → CRUD
    ├── useRevenueOverrides(month)  → overrides for client values
    └── useCategories()             → predefined + custom
```

---

## Database Schema (New tables)

### `expense_categories`
```sql
id uuid PK, name text UNIQUE, is_predefined boolean, created_at
```

### `fixed_expenses`
```sql
id uuid PK, name text, value numeric(10,2), category_id uuid FK,
is_active boolean DEFAULT true, created_at, updated_at
```

### `pontual_entries`
```sql
id uuid PK, type 'income'|'expense', description text, value numeric(10,2),
date date, category_id uuid FK, created_at
```

### `revenue_overrides`
```sql
id uuid PK, client_id uuid FK, month date (first of month),
override_value numeric(10,2), notes text, created_at
UNIQUE(client_id, month)
```

Old `financial_records` table becomes unused.

---

## Components

### FinancialPage (rewrite)
- Month navigator (prev/next arrows + month/year display)
- Summary card: receita | despesa | saldo
- Expand: 3 sections (revenue, fixed, pontual)
- Action buttons: "Nova Despesa Fixa", "Novo Lancamento"

### MonthlySummaryCard
- 3 values: receita total (success), despesa total (danger), saldo (success/danger)
- Clickable to expand/collapse

### RevenueSection
- List of active clients with monthly_value
- "Ajustar" button per client opens inline override input
- Shows override indicator when overridden

### FixedExpensesSection
- List of active fixed expenses with name, category badge, value
- Toggle active/inactive

### PontualEntriesSection
- List of entries for the month
- Entrada (success) / Saida (danger) badge + description + value
- Delete button

### FixedExpenseDialog
- Name, value, category (CategorySelector)

### PontualEntryDialog
- Type toggle (Entrada/Saida), description, value, date, category

### CategorySelector
- Radix Select with predefined + custom categories
- "Nova categoria" inline creation

---

## File Map

### New files
| File | Responsibility |
|------|---------------|
| `supabase/migrations/00005_financial_v2.sql` | New tables + seed categories |
| `src/features/financial/types.ts` | New types |
| `src/features/financial/hooks/use-categories.ts` | Categories CRUD |
| `src/features/financial/hooks/use-fixed-expenses.ts` | Fixed expenses CRUD |
| `src/features/financial/hooks/use-pontual-entries.ts` | Pontual entries CRUD |
| `src/features/financial/hooks/use-revenue-overrides.ts` | Revenue overrides |
| `src/features/financial/hooks/use-financial-summary.ts` | Computed summary |
| `src/features/financial/components/monthly-summary-card.tsx` | Summary display |
| `src/features/financial/components/revenue-section.tsx` | Client revenue list |
| `src/features/financial/components/fixed-expenses-section.tsx` | Fixed expenses list |
| `src/features/financial/components/pontual-entries-section.tsx` | Pontual entries list |
| `src/features/financial/components/fixed-expense-dialog.tsx` | Create fixed expense |
| `src/features/financial/components/pontual-entry-dialog.tsx` | Create pontual entry |
| `src/features/financial/components/category-selector.tsx` | Category picker |

### Rewritten files
| File | Change |
|------|--------|
| `src/features/financial/financial-page.tsx` | Complete rewrite |

### Deleted files
| File | Reason |
|------|--------|
| `src/features/financial/hooks/use-financial-records.ts` | Old model |
| `src/features/financial/hooks/use-create-record.ts` | Old model |
| `src/features/financial/hooks/use-update-record.ts` | Old model |
| `src/features/financial/hooks/use-collaborators.ts` | Old model |
| `src/features/financial/hooks/index.ts` | Will be recreated |
| `src/features/financial/components/financial-record-card.tsx` | Old model |
| `src/features/financial/components/create-edit-record-dialog.tsx` | Old model |
| `src/features/financial/components/collaborator-selector.tsx` | Old model |
