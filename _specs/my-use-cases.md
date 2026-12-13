# Spec for my-use-cases

branch: claude/feature/my-use-cases

## Summary
Fill in the "My use cases" page so an employee can list, create, edit and delete their own AI use cases. This is the
core of the employee role in `_specs/00-project-overview.md` ("Employee: My use cases") and covers these grading checks:
- "As an employee, a new use case can be created and appears in My use cases with status Idea"
- "The employee can edit and delete their own use case"
- "The employee does not see use cases created by other users"
- "Back in the employee account, the new status and comment are visible" (the employee side of it)

The database from `database-schema-rls` already enforces who can see and change what. This feature adds the screens and
a small shared data layer that the later Review and Dashboard features reuse. A manager's My use cases page shows only
their own use cases too: seeing everyone's belongs to Review.

## Functional Requirements
- **List (`/my-use-cases`)**
  - Shows only the logged-in user's own use cases, newest first.
  - Each item shows: title, AI tool, hours saved per week, status (as a coloured badge), department, and the manager comment when there is one (labelled "Manager comment").
  - An empty state explains what a use case is and has a button to create the first one.
  - A "New use case" button is always visible.
  - Loading and error states are shown in plain language, with a way to retry.
- **Create (`/my-use-cases/new`)**
  - Fields:
    - Title: required.
    - Problem it solves: required, multi-line.
    - AI tool used: dropdown with ChatGPT, Claude, Copilot, Gemini, Other.
    - Department: dropdown loaded from the database, defaulting to the user's own department.
    - Hours saved per week: number, 0 or more; decimals allowed.
  - Status and manager comment are not part of the form. A new use case always starts as Idea; the database guarantees it.
  - On success the user returns to the list, sees the new use case at the top with status Idea, and a short confirmation message.
  - Validation messages appear next to the fields; nothing is sent while the form is invalid.
- **Edit (`/my-use-cases/:id/edit`)**
  - Same form, filled with the current values.
  - Shows the current status and manager comment read-only, so the employee can see them but not change them.
  - Saving changes only title, problem, AI tool, department and hours.
  - If the use case does not exist or belongs to someone else, a "Use case not found" message is shown (the database returns nothing).
- **Delete**
  - Each item has a Delete action with an inline "Are you sure?" confirmation (no browser pop-up).
  - After deleting, the item disappears from the list and a short confirmation is shown.
- **Shared pieces for later features**
  - One list of AI tools and one list of statuses (with display colours), used by every screen.
  - Data functions for use cases and departments that take the Supabase client as input, so the same functions are used by the screens and by the automated tests.
- **Navigation**
  - The create and edit pages can be refreshed and opened directly (they are normal routes behind login).
  - A "Back to My use cases" link on the form pages.

## Possible Edge Cases 
- Hours entered as empty, negative, or text: a field error, nothing saved. "0" is valid.
- Title or problem made of spaces only: treated as empty.
- Very long title or problem: kept; the list truncates long text visually but the edit form shows everything.
- A user without a department in their profile: the department dropdown starts empty and must be chosen.
- Double-clicking Save does not create two use cases.
- Network or database error while saving or deleting: a clear message, and the form keeps what the user typed.
- A manager has changed the status while the employee has the edit form open: saving the form does not overwrite the status or comment, because they are never sent.
- A manager using My use cases sees only their own use cases there.
- Opening `/my-use-cases/<random id>/edit`: shows "Use case not found", not a crash.

## Acceptance Criteria 
- A newly signed-up employee sees the empty state, creates a use case, and it appears at the top of My use cases with status Idea.
- The employee can edit the title, problem, tool, department and hours, and the list shows the new values.
- The employee can delete their own use case after confirming, and it is gone after a page refresh.
- A second employee does not see the first employee's use cases, and opening the first employee's edit URL shows "Use case not found".
- After a manager sets a status and comment in the database, the employee sees both on the list and on the edit page, read-only.
- Refreshing `/my-use-cases`, `/my-use-cases/new` and an edit page on the live site works without a 404.
- `npm run build` and `npm test` pass.

## Open Questions 
- Should hours allow decimals (for example 1.5)? Recommended: yes; the column is numeric.
- Should deleting ask for confirmation? Recommended: yes, inline, because a delete cannot be undone.
- Should the list be cards or a table? Recommended: cards on phones, a compact table-like layout on wide screens; the grader only needs the four required fields to be clearly visible.

## Testing Guidelines
Create a test file(s) in the ./tests folder for the new feature and create meaningful tests for the following cases, without going too heavy:
- Use case form validation: required title and problem, valid AI tool, department required, hours 0 or more.
- The save payload never contains status, manager comment or author.
- The list page renders the required fields and the manager comment for given rows, and the empty state when there are none.
- Live database (skipped without test accounts): a new employee use case is stored as Idea, appears in that employee's list newest first, can be edited and deleted, and is not visible to another employee.
