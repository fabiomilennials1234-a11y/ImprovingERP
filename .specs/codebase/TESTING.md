# Testing Infrastructure

## Test Frameworks

**Unit:** Vitest 4.1 (globals: false — explicit imports required)
**E2E:** Not configured
**Coverage:** Not configured

## Test Organization

**Location:** Co-located `__tests__/` directories within feature modules
**Naming:** `[module].test.ts`
**Structure:** Describe blocks per function, test cases per scenario

## Testing Patterns

### Unit Tests

**Approach:** Pure function testing with explicit imports
**Location:** `src/features/pipelines/shared/lib/__tests__/sla.test.ts`
**Pattern:** Test pure logic (SLA calculations) in isolation. No mocking of Supabase or React.

### Integration Tests

**Approach:** Not implemented yet
**Location:** N/A

### E2E Tests

**Approach:** Not implemented yet
**Location:** N/A

## Test Execution

**Commands:**
- `pnpm test` — run all tests once (`vitest run`)
- `pnpm test:watch` — watch mode (`vitest`)

**Configuration:** `vitest.config.ts` — path aliases via `@/`, globals disabled

## Test Coverage Matrix

| Code Layer | Required Test Type | Location Pattern | Run Command |
|---|---|---|---|
| Pure logic (SLA, utils) | unit | `src/**/__tests__/*.test.ts` | `pnpm test` |
| React hooks | none (not tested yet) | - | - |
| React components | none (not tested yet) | - | - |
| Supabase queries | none (not tested yet) | - | - |

## Parallelism Assessment

| Test Type | Parallel-Safe? | Isolation Model | Evidence |
|---|---|---|---|
| Unit (Vitest) | Yes | Pure functions, no shared state | `sla.test.ts` uses only function inputs/outputs |

## Gate Check Commands

| Gate Level | When to Use | Command |
|---|---|---|
| Quick | After tasks with unit tests | `pnpm test` |
| Build | After phase completion | `pnpm typecheck && pnpm lint && pnpm test && pnpm build` |
