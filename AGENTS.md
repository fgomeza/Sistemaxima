# AGENTS.md

## Project rules

- **TDD always.** For every bug fix or feature, first write a test that fails for the reason described (reproduce the bug or state the new behaviour), run it and show it red, then change the code until it is green. A fix without a test that reproduced the problem is not done. Pick the lowest level that can see the problem: unit (`tests/unit`), component (`tests/component`), or browser (`e2e/`) when it depends on Next.js runtime behaviour such as routing, caching or prefetch.
- Before writing code, read `README.md`, `docs/preguntas-y-supuestos.md`, the module you touch in `docs/modulos/`, and the relevant sections of `docs/fuentes/HANDOFF.html`. The handoff is the source of truth for the data model, rules (DR-xxx, AR-xxx) and screens (S-xxx).
- `docs/fuentes/HANDOFF.html` is not in the repo yet. Until it is, the schema in `supabase/migrations/` was inferred from `docs/` and is listed under "Supuestos de implementación" in `docs/preguntas-y-supuestos.md`. When the handoff arrives, reconcile the schema with it before building on top.
- New payroll rules use provisional IDs `PR-xxx` until Francisco assigns DR numbers.
- Never invent business rules. If the docs don't cover a case, ask Francisco and record the answer in `docs/preguntas-y-supuestos.md`.
- Respect design status: *confirmed* → build as written; *candidate* → build, keep easy to change; *not designed* (handoff §7) or a rejected screen → do not build without Francisco's confirmation.
- Cite rule and screen IDs in code comments and test names (e.g. `DR-015 quote totals`). IDs are stable; never renumber.
- UI text and stored values (statuses, kinds, categories) are Spanish. Table and column names are English `snake_case`, tables plural. Every table has `id uuid`, `created_at`, `updated_at`.
- Money is `numeric(14,2)` with its own currency column (`CRC` | `USD`). Never `float`. Never convert across currencies in derived figures.
- Derived values (totals, balances, por cobrar, por pagar, statuses that can be computed) are never stored: compute them in views or queries.
- Contribution rates (CCSS, INS) and payroll parameters live in dated tables, never hard-coded.
- No real cédulas, bank accounts, phone numbers, passwords or credentials in code, seeds, fixtures or docs. Founders-only columns stay founders-only in RLS.
- RLS is on from the first migration. Workers must never see salaries or company finances.
- Every new table also needs `grant select, insert, update, delete ... to authenticated` in its migration: neither hosted Supabase nor our Neon Data API grants it by default. Grant nothing to `anon` (Neon: `anonymous`).
- Files: the only approved upload is one file per supplier quote (AR-003). Anything else needs Francisco's approval.
- Pure business logic (payroll, jornadas, estimates, IVA) lives in `src/domain/` with no I/O. Database access only from `src/server/` with `import 'server-only'`. Validate every input with Zod.
- Two providers behind `DB_PROVIDER=neon|supabase` (ADR 0003); Neon is live. Data goes through `dataClient()` (`src/server/db`) and logins through `authProvider()` (`src/server/auth`). Provider SDKs are imported only in `src/server/(db|auth)/(supabase|neon)*.ts` (enforced by `tests/unit/provider-boundary.test.ts`).
- Migrations live in `supabase/migrations/`, the single source for both providers (`scripts/db/lib/to-neon.mts` translates). The Netlify build applies them: Neon branch `dev` from previews and branch deploys, `production` from `main`. Write them expand-then-contract: production serves the old code while its build migrates, so add first and remove in a later deploy.
- Develop against the Neon `dev` branch (fictitious data; `.env.local` points at it). `npm run db:test` and `npm run test:e2e` each run on their own throwaway branch. Anything that touches the `production` branch or Supabase (`--production`, `db:copy`) is Francisco's to run.
- Don't start Docker or Supabase without asking.
- From a `'use client'` module, server files import only components; shared data and helpers go in a plain module (enforced by `tests/unit/client-boundary.test.ts`).
- Founder screens are static client shells (ADR 0002). `src/app/(app)/layout.tsx` and every `page.tsx`, `layout.tsx` and `loading.tsx` under `(app)` must not read cookies, the session, `params` or `searchParams`: that makes every screen dynamic and slow again (enforced by `tests/unit/static-shell.test.ts`). A page exports `metadata` and renders a `'use client'` `*-screen.tsx`, inside `<Suspense>` if it uses `useSearchParams()`. `[id]` pages export `generateStaticParams() { return []; }`. Keep `experimental.staleTimes` in `next.config.ts`: without it every click goes back to the server (guarded by `static-shell.test.ts`; `npm run test:nav` proves it end to end, stop your own `next dev` first). How and why: `docs/guides/fast-navigation-nextjs.md`.
- Screen data: one GET route per screen in `src/app/api/<screen>/route.ts`, built with `apiRoute` (`src/server/api.ts`: 401/403/Zod/404), calling a view in `src/server/views/`. Register it in `views` (`src/hooks/queries.ts`) and read it with `useView` + `QueryView`. Never compute "today" in prerendered markup (outside the query data or the `useSearchParams` boundary).
- Writes stay server actions that return `ActionState` (`src/server/forms.ts`), with no `revalidatePath` or `redirect`: return `{ status: 'ok', id }` and let the client navigate. Forms use `useFormAction`, buttons `useAction` (`src/hooks/use-form-action.ts`); both invalidate the query cache. Next.js 16 runs with `cacheComponents` off.
- Run `npm run check` (lint + typecheck + tests) before finishing a task.
- Docs are in Spanish; code, identifiers and commit messages in English.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
