# CLAUDE.md: AI Use-Case Tracker

Employees log how they use AI at work; a manager reviews entries and sees hours saved per week by tool and department.
Full requirements: `_specs/00-project-overview.md`. Feature specs: `_specs/<feature-slug>.md` (created with `/spec`).

## Stack
- Vite + React (JavaScript) + React Router
- Tailwind CSS
- Supabase (Postgres, Auth, RLS) via `@supabase/supabase-js`
- Hosting: Netlify (auto-deploy from `main`), Supabase free tier

## Folder structure (target; update as it grows)
```
.claude/commands/spec.md      /spec command: creates branch + feature spec
.claude/skills/<name>/SKILL.md  custom skills; new-dashboard-card: how to add a dashboard number that matches the data
_specs/                       project overview, template, one spec per feature
supabase/migrations/          all SQL: schema, triggers, functions, RLS, seed
src/main.jsx, src/App.jsx     entry point and routes
src/lib/supabase.js           the single Supabase client (anon key only)
src/lib/config.js             GitHub URL, demo manager credentials, roles
src/lib/auth.js               pure helpers: sign-up validation/payload, route access, auth error text
src/lib/constants.js          AI_TOOLS, STATUSES, status badge colours (single source for every screen)
src/lib/useCases.js           ALL use case / department queries + form validation; every function takes the Supabase client first
src/lib/dashboard.js          dashboard query + computeDashboardStats (pure; hours count only status In use)
src/context/AuthContext.jsx   session + profile (role) for the whole app; useAuth()
src/pages/                    one file per route
src/components/               shared UI (Layout, Header, Footer, ProtectedRoute, LoginForm, UseCaseCard, ReviewCard, StatCard, PasswordInput)
netlify.toml                  Netlify build settings
tests/                        Vitest tests; *.live.test.js run against live Supabase (skip without .env.local); tests/helpers/live.js logs in test users; test files run one at a time (shared test accounts)
public/_redirects             /* /index.html 200
```

## Database tables
`departments`, `profiles`, `use_cases`. Names and columns are fixed by the course; see `_specs/00-project-overview.md`.
- `use_cases.ai_tool` ∈ ChatGPT, Claude, Copilot, Gemini, Other
- `use_cases.status` ∈ Idea, Testing, In use, Rejected (default Idea)
- `profiles.role` ∈ employee, manager (default employee)

## Commands
```
npm install         install dependencies
npm run dev         run locally (http://localhost:5173)
npm run build       production build (must pass before every PR)
npm run preview     serve the production build
npm test            run the tests in ./tests (Vitest)
```
Migrations: paste the file from `supabase/migrations/` into the Supabase SQL editor and run it, in filename order.

## Environment
`.env` (git-ignored) holds `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. `.env.example` lists the names with no values.
Test accounts for `./tests` (`TEST_EMPLOYEE_A_*`, `TEST_EMPLOYEE_B_*`, `TEST_MANAGER_*`) go in `.env.local` (git-ignored). Tests use the anon key only.

## Database files
- `supabase/migrations/20261213190000_init_schema.sql`: tables, department seed, `is_manager()`, sign-up profile trigger, role and column protection triggers, `updated_at` trigger, explicit Data API grants, all RLS policies.
- `supabase/migrations/20261213200000_revoke_extra_privileges.sql`: removes default TRUNCATE / REFERENCES / TRIGGER rights from `anon` and `authenticated`.
- `supabase/migrations/20261213210000_seed_sample_use_cases.sql`: 12 sample use cases over all 5 departments, authored by the test employees and the demo manager (looked up by email; skips existing titles, so it is safe to re-run).

## Live services
- Live app (Netlify, public, deploys `main`): https://ai-use-case-tracker-academy.netlify.app
- GitHub: https://github.com/tomeaicat-pixel/ai-use-case-tracker (public)
- Demo manager (shown on the log-in page on purpose): see `DEMO_MANAGER` in `src/lib/config.js`. Role set to `manager` in the SQL editor.
- Test employees `test.employee.a@example.com` (Sales) and `test.employee.b@example.com` (HR); passwords only in `.env.local`.
- Supabase project ref: `ckcbegdvhbdnxmocvzzy` (URL `https://ckcbegdvhbdnxmocvzzy.supabase.co`). Email confirmation is off. API access to new tables is NOT granted automatically: every new table needs explicit `grant` statements in its migration.

## Routes
`/` landing + log-in form (public) · `/login` · `/signup` (logged-out only) · `/my-use-cases`, `/my-use-cases/new`, `/my-use-cases/:id/edit` (logged in, own rows only) · `/review` (filters in the address: `?status=…&department=<id>`), `/dashboard` (managers; `ProtectedRoute requiredRole="manager"`) · `*` not found.

## Rules for Claude Code
1. **Spec first.** Every feature starts with `/spec <idea>`, which creates the branch `claude/feature/<slug>` and `_specs/<slug>.md`. No feature code until the user approves the spec. Implement only what the spec says; propose spec changes instead of drifting.
2. **Security lives in the database.** Every permission rule is an RLS policy or trigger in a migration. UI hiding is cosmetic only.
3. **Never** use or ask for the `service_role` key in frontend code, the repo, or Netlify. Only the anon key.
4. Every schema change is a new file in `supabase/migrations/` (`YYYYMMDDHHMMSS_name.sql`). Never edit a migration that has already been run; add a new one.
5. Use the exact table and column names above. Status and AI tool values are spelled exactly as listed.
6. One branch per feature (`claude/feature/<slug>`), merged to `main` through a GitHub PR. `main` must always build and deploy. The working tree must be clean before running `/spec`.
7. Small commits with messages that say what changed. Never commit `.env`.
8. Before finishing a feature: tests from the spec's Testing Guidelines exist in `./tests` and pass, `npm run build` passes, the acceptance criteria are checked, and this file is updated if structure or commands changed.
9. Screens never query Supabase directly: add a function to `src/lib/useCases.js` and call it with `supabase`. Never send `status`, `manager_comment` or `user_id` from an employee form.
10. Keep it simple: plain React state and supabase-js queries, no extra state libraries. Cards and tables over charts.
