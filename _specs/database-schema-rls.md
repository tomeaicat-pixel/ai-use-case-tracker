# Spec for database-schema-rls

branch: claude/feature/database-schema-rls

## Summary
Create the Supabase database for the AI Use-Case Tracker: the three course tables (`departments`, `profiles`,
`use_cases`), the automatic profile creation on sign-up, and every permission rule from the "Security" section of
`_specs/00-project-overview.md`. All rules are enforced by the database itself, so they hold even when someone calls
the Supabase API directly from the browser console with the anon key.

Row Level Security decides which rows a user may touch. Rules about individual columns (`status`,
`manager_comment`, `role`) are enforced by database triggers that reject forbidden changes with an error. This is the
option chosen in the overview's design decision. Changes made by the project owner in the Supabase dashboard or SQL
editor are not restricted, which is how the manager role is assigned and how sample data is loaded later.

Everything is saved as a migration in `supabase/migrations/` so the database can be rebuilt from the repository.
No frontend code is part of this feature.

## Functional Requirements
- **Departments**
  - The table holds an id and a unique, non-empty name.
  - It is pre-filled with Sales, Marketing, Finance, HR and IT.
  - Every logged-in user can read departments. Nobody can create, change or delete them through the API.
- **Profiles**
  - One profile per Supabase Auth user, with the same id. It is removed when the auth user is removed.
  - Holds full name, department, role and creation time.
  - Created automatically when a user signs up, using the full name and department sent with the sign-up.
  - A new profile's role is always `employee`, whatever the sign-up data says.
  - Role can only be `employee` or `manager`.
  - A user can read and update their own profile. A manager can read all profiles, so author names can be shown in the review list.
  - No user can change any profile's role through the API, including their own. The role is changed only in the Supabase dashboard.
  - Users cannot create or delete profiles through the API.
- **Use cases**
  - Columns as defined by the course: id, author (`user_id`), title, problem, AI tool, department, hours saved per week, status, manager comment, created and updated times.
  - Title and problem are required and cannot be blank.
  - AI tool must be one of ChatGPT, Claude, Copilot, Gemini, Other.
  - Hours saved per week is a number of 0 or more.
  - Status must be one of Idea, Testing, In use, Rejected, and defaults to Idea.
  - The author is always the logged-in user who creates the row. A user cannot create a use case on behalf of someone else.
  - A new use case created by an employee always starts with status Idea and no manager comment, even if other values are sent.
  - The updated time is refreshed automatically on every change.
- **Employee permissions on use cases**
  - Can read, create, update and delete only their own use cases.
  - Can change title, problem, AI tool, department and hours on their own use cases.
  - Cannot change status or manager comment, even on their own use cases. The attempt fails with an error.
  - Cannot change the author of a use case.
- **Manager permissions on use cases**
  - Can read all use cases from all users.
  - Can change status and manager comment on any use case.
  - Cannot change the content (title, problem, AI tool, department, hours, author) of someone else's use case.
  - Has full employee rights on their own use cases.
- **Logged-out visitors**
  - Can read nothing from `profiles` or `use_cases`.
  - Can read department names, so the sign-up form can show the department dropdown before login. *(Pending confirmation, see Open Questions.)*
- **Migrations**
  - The whole schema, all triggers and functions, all policies and the department seed are in migration files under `supabase/migrations/`, named with a timestamp prefix.
  - Running them in order on a fresh Supabase project produces the complete working database.

## Possible Edge Cases 
- Sign-up without a department or with an invalid department id: the profile is still created, with no department, and sign-up does not fail.
- Sign-up without a full name: the profile is still created with an empty-safe fallback (for example, the part of the email before @), so sign-up never fails.
- Sign-up data that tries to set role to `manager`: ignored, role is `employee`.
- An employee sends an update that includes `status` with the same value it already has: allowed, because nothing actually changes.
- An employee updates only allowed fields: succeeds, and status and comment stay as the manager left them.
- A manager edits their own use case: allowed for all content fields and for status and comment.
- A user is promoted to manager or demoted to employee in the dashboard: the new permissions apply on their next request, with no code change.
- A manager clears a comment (sets it to empty): allowed.
- Hours saved sent as a negative number, or title as only spaces: rejected by the database.
- Deleting a department that use cases still point to: blocked by the database, so use cases are never left with a broken department.
- The manager check is used inside the profiles policies themselves: it must not cause an endless recursive check.
- Sample data inserted from the SQL editor later (no logged-in user): not blocked by the protection triggers.

## Acceptance Criteria 
- The migration runs without errors in the Supabase SQL editor on a fresh project.
- The Table Editor shows RLS enabled on `departments`, `profiles` and `use_cases`.
- `departments` contains Sales, Marketing, Finance, HR and IT.
- Signing up a test user creates a matching `profiles` row with role `employee`, the entered full name and the chosen department.
- Changing a profile's role to `manager` in the Table Editor succeeds.
- Logged in as an employee (browser console, anon key):
  - Reading another employee's use case returns no rows.
  - Updating the status of their own use case fails with an error.
  - Updating the manager comment of their own use case fails with an error.
  - Creating a use case with status In use stores it as Idea.
  - Updating their own profile role to manager fails with an error.
  - Updating or deleting another employee's use case affects no rows.
  - Creating, editing and deleting their own use case succeeds.
- Logged in as a manager:
  - Reading use cases returns rows from all users, with author names available.
  - Changing status and manager comment on another user's use case succeeds.
  - Changing the title of another user's use case fails with an error.
- Logged out: reading `use_cases` and `profiles` returns no rows.

## Open Questions 
All resolved on 2026-12-13 (approved with the recommendations):
- Logged-out visitors can read department names, so the sign-up form can offer the dropdown. **Yes.**
- Managers can delete other people's use cases. **No.**
- Managers can change other users' roles from the app. **No**, only in the Supabase dashboard.
- The department on a use case defaults to the author's profile department. **Yes, as a form default in the frontend only.** The database keeps it a free choice.

## Testing Guidelines
Create a test file(s) in the ./tests folder for the new feature and create meaningful tests for the following cases, without going too heavy:
- An employee test account can create, read, update and delete its own use case.
- A second employee cannot read, update or delete the first employee's use case.
- An employee cannot change status or manager comment on their own use case (the request returns an error).
- A use case created with a non-Idea status is stored as Idea.
- An employee cannot change their own role.
- The demo manager can read all use cases and change status and comment, but cannot change another user's title.
- A logged-out client reads no use cases or profiles.
- Tests use only the anon key and test accounts from a git-ignored env file, never the service_role key. They are skipped with a clear message when those env values are missing. Test runner setup happens with the app scaffold if it does not exist yet.
