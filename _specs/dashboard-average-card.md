# Spec for dashboard-average-card

branch: claude/feature/dashboard-average-card

## Summary
Add one card to the top row of the manager Dashboard: "Average hours per In use use case". It tells the manager how much
a typical adopted use case saves each week. It is built with the project's custom skill
`.claude/skills/new-dashboard-card/SKILL.md`, which is the first time the skill is invoked as a skill.

## Functional Requirements
- The top row shows three cards: Hours saved per week, Average hours per In use use case, Use cases.
- The average equals total In use hours divided by the number of In use use cases.
- Only use cases with status In use count, the same rule as every other hours number.
- With no In use use cases the card shows 0, not an error or "NaN".
- The value is shown with at most one decimal, like every other hours number.
- The card's hint states the rule ("Total In use hours ÷ In use use cases").

## Possible Edge Cases
- No use cases at all, or none In use: 0.
- In use use cases with 0 hours: they count in the division and lower the average.
- Decimals that do not divide evenly (7.5 ÷ 4 = 1.875): shown as 1.9.

## Acceptance Criteria
- With the current live data (17.5 hours over 5 In use use cases) the card shows 3.5.
- The card equals the hours card divided by the In use count shown under it.
- `npm run build` and `npm test` pass.

## Open Questions
- Round in the calculation or only on screen? Recommended: keep two decimals in the calculation and format on screen,
  as the skill says.

## Testing Guidelines
Create a test file(s) in the ./tests folder for the new feature and create meaningful tests for the following cases, without going too heavy:
- The calculation: hand-checked average for the sample rows (Testing and Rejected hours excluded), and 0 with no In use rows.
- The dashboard page shows the average in the top row.
- Live database (skipped without test accounts): the average equals a direct sum of In use hours divided by their count.
