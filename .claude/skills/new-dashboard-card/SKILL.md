---
name: new-dashboard-card
description: Add or change a number, card or table on the manager Dashboard (/dashboard) of the AI Use-Case Tracker so it always matches the data. Use when asked for a new dashboard metric, KPI, card, breakdown or table, or when a dashboard number looks wrong.
---

# Add a dashboard card

The grading check is "The dashboard shows numbers that match the data". Every dashboard number therefore comes from one
pure calculation that is tested with hand-checked numbers. Follow these steps in order.

## The rules every number follows
- **Hours count only status `In use`.** Idea, Testing and Rejected never add hours. This is the course definition.
- **Counts include every status** unless the card's label says otherwise (for example "In use use cases").
- **Show zeros.** Every status, department and AI tool appears, even with 0, so the manager sees the full picture.
- **One source of lists.** Statuses and tools come from `src/lib/constants.js` (`STATUSES`, `AI_TOOLS`); departments come
  from the `departments` table. Never type these names into a component.
- **Format hours with `formatHours`** from `src/lib/useCases.js` (at most one decimal). Do the maths on numbers, format
  only when rendering.
- **Totals must agree.** A breakdown table's total row equals the matching top card.

## Steps
1. **Calculate.** Add the new field to `computeDashboardStats(useCases, departments)` in `src/lib/dashboard.js`. It is a
   pure function: no Supabase, no React. Convert hours with `Number(...)`, because Postgres `numeric` may arrive as a
   string. If the number needs a column the dashboard query does not select yet, add it to `DASHBOARD_COLUMNS` in the
   same file (never query Supabase from the page; see CLAUDE.md rule 9).
2. **Test the calculation first.** In `tests/dashboard.test.jsx`, extend the `sample` rows only if needed and assert the
   exact expected value, worked out by hand in a comment next to it (for example `// 2 + 1.5 (In use only) = 3.5`).
   Include at least one Rejected or Testing row with hours, to prove it is excluded.
3. **Show it.**
   - A single number: render `<StatCard label="…" value={…} hint="…" tone="…" />` from
     `src/components/StatCard.jsx`. The label says what is counted, the hint says the rule (for example "In use only").
     `tone` is a status name for status cards, or left out.
   - A breakdown: a simple table with a header row and a total row when it holds hours. No chart libraries.
4. **Test the screen.** Add one assertion in `tests/dashboard.test.jsx` that the page shows the new value for the
   sample rows.
5. **Check against the live data.** If the number is an hours total or a count, add or extend a case in
   `tests/dashboard.live.test.js` that compares it with a direct sum over `listDashboardUseCases(client)` as the manager.
6. **Run** `npm test` and `npm run build`. Both must pass.
7. **Document.** If the card adds a rule (for example a new filter), add it to `_specs/dashboard.md`.

## Checklist before you finish
- [ ] Hours use only In use rows.
- [ ] Zeros are shown.
- [ ] The total row equals the top card.
- [ ] A unit test has hand-checked numbers.
- [ ] The page test sees the value.
- [ ] No new Supabase query in the page component.
