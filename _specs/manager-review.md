# Spec for manager-review

branch: claude/feature/manager-review

## Summary
Fill in the Review page (`/review`) so a manager can see every employee's use case, filter them, and set a status and a
comment on each one. This is the "Manager: Review" part of `_specs/00-project-overview.md` and covers these grading checks:
- "The demo manager can log in and sees all use cases, including the grader's"
- "The manager can filter by status and department, change a status and add a comment"
- "Back in the employee account, the new status and comment are visible" (the manager side of it; the employee side is
  already built in `my-use-cases`)

The database already lets managers read all use cases and change only status and manager comment on other people's rows.
This feature adds the screen. Employees who open `/review` see the existing "Managers only" message.

## Functional Requirements
- **List (`/review`, managers only)**
  - Shows all use cases from all users, newest first.
  - Each item shows: title, author name, department, AI tool, hours saved per week, the problem it solves, the current
    status (coloured badge) and the current manager comment.
  - A count of how many use cases match the current filters ("Showing 7 use cases").
  - Loading, empty and error states in plain language, with a way to retry.
- **Filters**
  - A status filter: All statuses, Idea, Testing, In use, Rejected.
  - A department filter: All departments plus every department from the database.
  - Both filters can be combined. Changing a filter updates the list straight away.
  - A "Clear filters" action when any filter is set.
  - The chosen filters are kept in the page address, so a refresh keeps them.
  - When nothing matches, the empty state says so and offers to clear the filters.
- **Review a use case**
  - Each item has a status dropdown (the four statuses) and a comment box, filled with the current values.
  - A Save button per item. It is enabled only when the status or comment has changed.
  - Saving sends only status and comment. A short "Saved" confirmation appears on that item.
  - An empty comment removes the comment.
  - If the saved item no longer matches the status filter, it stays visible until the list is reloaded, so the manager
    sees what they just did.
  - Errors while saving appear on that item and keep what the manager typed.
- **Navigation**
  - The Review link in the header is shown only to managers (already the case).
  - `/review` can be refreshed and opened directly.

## Possible Edge Cases
- An employee opens `/review`: "Managers only" message; the database would return only their own rows anyway.
- A use case whose author profile has no name: show "Unknown author".
- A department filter value in the address that does not exist: treated as "All departments".
- A status filter value in the address that is not a valid status: treated as "All statuses".
- A very long comment: allowed; the box grows or scrolls.
- Two managers editing the same item: the last save wins; acceptable for this project.
- The use case was deleted by its author while the manager had the page open: a clear error on save.
- The manager reviews their own use case: allowed, same form.
- Saving the same values again: the Save button is disabled, nothing is sent.

## Acceptance Criteria
- The demo manager sees use cases from every employee, including one just created by a new employee account.
- Filtering by status shows only that status; filtering by department shows only that department; both together work.
- Refreshing `/review?status=Idea` keeps the filter.
- The manager changes a use case from Idea to Testing and adds a comment; after a reload the new values are shown.
- Logged in as that employee, My use cases shows the new status and the comment.
- A manager cannot change the title, problem, tool, department or hours of another user's use case (the database refuses).
- An employee opening `/review` sees "Managers only".
- `npm run build` and `npm test` pass.

## Open Questions
- Should Save be per item or one Save for the whole page? Recommended: per item; it is clearer and a failed save affects
  only one item.
- Should filters live in the address? Recommended: yes, so refreshing keeps them (grading check "Refreshing any page does
  not return a 404" is about the route; this keeps the state too).
- Cards or a table? Recommended: cards, consistent with My use cases and readable on phones.

## Testing Guidelines
Create a test file(s) in the ./tests folder for the new feature and create meaningful tests for the following cases, without going too heavy:
- Reading filters from the address: valid values kept, unknown ones ignored.
- The review page renders author, department and status for given rows, and the Save button is enabled only after a change.
- Live database (skipped without test accounts): the manager sees an employee's new use case; status and department
  filters return only matching rows; the manager's status and comment are visible to the employee; the manager cannot
  change the content of another user's use case; an employee cannot set a status.
