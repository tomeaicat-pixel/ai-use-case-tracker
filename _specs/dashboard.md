# Spec for dashboard

branch: claude/feature/dashboard

## Summary
Fill in the Dashboard page (`/dashboard`, managers only) with the numbers from "Manager: Dashboard" in
`_specs/00-project-overview.md`: total hours saved per week (only use cases with status In use), the number of use cases
per status, hours saved per week by department, and the most used AI tools. It covers the grading check "The dashboard
shows numbers that match the data".

This feature also adds the project's custom Claude Code skill, `.claude/skills/new-dashboard-card/SKILL.md`, which
describes how to add a dashboard number so that it always matches the data. The dashboard's cards are built by following
that skill (the course requires one custom skill, used at least once).

## Functional Requirements
- **Data**
  - The dashboard reads every use case the manager can see (all of them, enforced by the database) in one request.
  - All numbers are calculated from that list in one place, so every card uses the same rules.
  - Hours count only use cases with status In use. Counts include every status unless a card says otherwise.
- **Cards (top row)**
  - Total hours saved per week (In use only), with the number of In use use cases underneath.
  - Average hours per In use use case (total In use hours ÷ In use use cases; 0 when none). Added in `dashboard-average-card`.
  - Total number of use cases.
  - One card per status (Idea, Testing, In use, Rejected) with its count, coloured like the status badges. A status with
    no use cases shows 0.
- **Hours saved per week by department**
  - A simple table: department, number of In use use cases, hours per week.
  - Every department appears, including those with 0, sorted by hours (highest first), then by name.
  - A total row that equals the total hours card.
- **Most used AI tools**
  - A simple table: AI tool, number of use cases (all statuses), hours per week (In use only).
  - Every tool appears, including those with 0, sorted by number of use cases (highest first), then in the usual tool order.
- **States**
  - Loading and error states in plain language, with a way to retry.
  - With no use cases at all, the cards show 0 and a short note explains that numbers appear once employees log use cases.
- **Freshness**
  - Numbers are loaded each time the page is opened, and a "Refresh" button reloads them.
- **Custom skill**
  - `.claude/skills/new-dashboard-card/SKILL.md` explains, step by step, how to add a new dashboard number: calculate it in
    the shared calculation, add a test with hand-checked numbers, show it with the shared card, and check it against the
    database.

## Possible Edge Cases
- Hours with decimals (1.5): totals are exact and shown with at most one decimal.
- A use case with 0 hours that is In use: counted in "In use" but adds 0 hours.
- A Rejected use case with many hours: not in any hours total.
- A use case whose department has no name loaded: grouped under "Unknown department".
- An employee opens `/dashboard`: "Managers only" message.
- A status changed on Review, then the manager opens Dashboard: the new numbers are shown (loaded fresh).

## Acceptance Criteria
- The total hours card equals the sum of hours of all In use use cases (checked against the database).
- The status cards add up to the total number of use cases.
- The department table's total equals the total hours card.
- Moving a use case with X hours to In use raises the total by X; moving it away lowers it by X.
- The AI tools table lists all five tools, most used first.
- `.claude/skills/new-dashboard-card/SKILL.md` exists and the dashboard cards follow it.
- `npm run build` and `npm test` pass.

## Open Questions
- Should "Most used AI tools" count all use cases or only In use ones? Recommended: all statuses (it measures adoption),
  with an extra In use hours column.
- Should hours by department include Testing? Recommended: no; the course defines saved hours as In use only, and every
  hours number follows the same rule.
- Charts? Recommended: no; cards and simple tables, as the course allows and CLAUDE.md prefers.

## Testing Guidelines
Create a test file(s) in the ./tests folder for the new feature and create meaningful tests for the following cases, without going too heavy:
- The calculation with a small hand-made list: total In use hours, counts per status (including zeros), hours per
  department (In use only, zeros included, sorted), tool counts sorted, decimals.
- The dashboard page renders the calculated numbers in its cards and tables.
- Live database (skipped without test accounts): the dashboard total equals a direct sum of In use hours, and moving a
  use case to In use raises the total by its hours.
