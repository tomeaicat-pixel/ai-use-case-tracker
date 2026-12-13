# 00 · Project overview: AI Use-Case Tracker

Source: *AI Use-Case Tracker: Project Spec*, AI Implementers Academy, Dec 7 2026.
This file is the source of truth. Every feature spec in `_specs/` (made with `/spec`) traces its requirements back to a section here.

## Product
A web app where employees log how they use AI at work and a manager reviews the entries. The app shows how many
hours per week AI saves the company, by tool and by department.

**Grading:** pass/fail on the live Netlify URL. All of the "Evaluation checklist" below must pass.

## Roles
| Role | Can do |
|---|---|
| Employee | Sign up, log in, create use cases, see / edit / delete **only their own**, see status and manager comment on their own |
| Manager | Everything an employee can do, plus see all use cases, filter them, change status, add a comment, see the dashboard |

- Every new sign-up is an employee. The manager role is set by hand in the Supabase dashboard and can never be chosen by the user.

## Required features
### Public pages
- Landing page at `/`: what the app does, buttons to log in and sign up. *(Our addition, not in the course spec.)*
- Login page shows the **demo manager email and password** (required for grading).

### Authentication
- Sign up (email, password, full name, department), log in, log out with Supabase Auth.
- Pages behind login redirect to `/login` when not logged in.

### Employee: My use cases
- List of own use cases, newest first: title, AI tool, hours saved per week, status (and manager comment).
- Create form: Title (required), Problem (required, multi-line), AI tool (ChatGPT / Claude / Copilot / Gemini / Other),
  Department (dropdown loaded from DB), Hours saved per week (number ≥ 0).
- Edit and delete own use cases. New use cases start with status `Idea`. Employee sees but cannot change status/comment.

### Manager: Review
- List of all use cases with the author's name. Filters by status and by department.
- Change status: Idea, Testing, In use, Rejected. Add or edit a short manager comment.

### Manager: Dashboard
- Total hours saved per week (only status `In use`).
- Number of use cases per status.
- Hours saved per week by department.
- Most used AI tools.
- Cards or simple tables are enough; charts optional.

### Other
- ≥ 10 sample use cases across ≥ 3 departments.
- Footer link to the GitHub repository.

## Data model (names are fixed by the course; extra columns allowed)
- `departments(id uuid pk, name text)`
- `profiles(id uuid pk → auth.users, full_name text, department_id uuid → departments, role text default 'employee', created_at timestamptz default now())`
- `use_cases(id uuid pk, user_id uuid → profiles, title text, problem text, ai_tool text, department_id uuid → departments,
  hours_saved_per_week numeric ≥ 0, status text default 'Idea', manager_comment text, created_at timestamptz default now(), updated_at timestamptz)`
- All SQL (schema, triggers, RLS) lives in `supabase/migrations/`.

## Security (enforced in the database, never only in the UI)
- RLS on every table.
- Employees: read / create / edit / delete only their own use cases.
- Employees cannot change `status` or `manager_comment`, even on their own rows (trigger or function, since RLS is per row).
- Managers: read all use cases, update `status` and `manager_comment`.
- Users cannot change their own role. New profiles always get `employee`.
- All logged-in users can read departments.
- Frontend uses only the anon (publishable) key. `service_role` never goes in code, repo or Netlify.

## Design decision: protecting `status` and `manager_comment`
RLS controls *rows*, not *columns*, so a second mechanism is needed. Options considered:
- **A. BEFORE INSERT/UPDATE trigger (chosen).** Rejects with an error when a non-manager changes `status` or
  `manager_comment`; forces `Idea` on insert. Plain supabase-js updates keep working, and the forbidden change visibly fails.
  The same trigger stops managers editing the *content* of other people's use cases, and a similar trigger blocks `role` changes on `profiles`.
- B. Column privileges (`REVOKE UPDATE (status, manager_comment)`) plus a manager-only RPC: strict but splits the update path and is easy to misconfigure.
- C. All writes through database functions (RPC): full control, much more code.

Pending decisions for the database spec:
1. Allow logged-out visitors to read department names, so the sign-up form can show the dropdown (recommended), or ask for department after first login.
2. Managers cannot delete other people's use cases (recommended; not required by the course).

## Workflow rules
- Built with Claude Code. `CLAUDE.md` written before the first feature and kept up to date.
- One GitHub repo. `main` is always deployable. One branch per feature, merged through a GitHub pull request.
- `.env` in `.gitignore`; `.env.example` committed with names only.
- At least one custom skill in `.claude/skills/<name>/SKILL.md`, used at least once, committed.

## Stack and hosting
- Vite + React + supabase-js + Tailwind. Netlify (auto-deploy from `main`), Supabase free tier.
- Netlify env: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`. `public/_redirects` contains `/* /index.html 200`.
- Supabase: Site URL = Netlify URL; email confirmation **off**; keep the project active until graded.

## Feature roadmap (one `/spec` + one branch each)
| Order | `/spec` idea | Branch | Course step |
|---|---|---|---|
| 1 | Database schema, triggers, RLS | `claude/feature/database-schema-rls` | 3 |
| 2 | App scaffold, landing page, auth, deploy | `claude/feature/landing-and-auth` | 4 |
| 3 | My use cases (create, edit, delete) | `claude/feature/use-case-form` | 5 |
| 4 | Manager review (list, filters, status, comment) | `claude/feature/manager-review` | 6–7 |
| 5 | Custom skill + dashboard | `claude/feature/dashboard` | 8 |
| 6 | Sample data + footer | `claude/feature/seed-and-footer` | 9 |
| 7 | Final QA against checklist | fixes as needed | 10 |

Stretch (optional, ungraded): Edge Function auto-categorization; screenshot attachment in private storage.

## Evaluation checklist (run in a private window before submitting)
- [ ] URL opens over https and the login page loads without errors
- [ ] A new user can sign up, log in and log out
- [ ] As an employee, a new use case can be created and appears in My use cases with status Idea
- [ ] The employee can edit and delete their own use case
- [ ] The employee does not see use cases created by other users
- [ ] The demo manager can log in and sees all use cases, including the grader's
- [ ] The manager can filter by status and department, change a status and add a comment
- [ ] Back in the employee account, the new status and comment are visible
- [ ] The dashboard shows numbers that match the data
- [ ] Refreshing any page does not return a 404
- [ ] The footer links to the GitHub repository
