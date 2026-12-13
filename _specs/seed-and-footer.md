# Spec for seed-and-footer

branch: claude/feature/seed-and-footer

## Summary
Meet the two remaining course requirements from `_specs/00-project-overview.md` ("Other"): at least 10 sample use cases
across at least 3 departments, and a footer link to the GitHub repository. The footer link already exists (built in
`landing-and-auth`); this feature adds the sample data so the Review page and Dashboard show meaningful numbers when the
grader opens them.

## Functional Requirements
- A new migration adds 12 sample use cases over all 5 departments (Sales, Marketing, Finance, HR, IT).
- Statuses are mixed (Idea, Testing, In use, Rejected), and most reviewed ones have a realistic manager comment.
- Hours vary, including decimals, so the dashboard totals are easy to check by hand.
- Authors are existing project accounts (the two test employees and the demo manager), looked up by email, so no new
  accounts or passwords are created.
- Running the migration twice adds nothing (rows with an existing title are skipped).
- The migration ends with a check query that shows use cases and hours per department and status.
- The footer on every page links to https://github.com/tomeaicat-pixel/ai-use-case-tracker (already in place; checked).

## Possible Edge Cases
- An author email that does not exist: its samples are skipped, not an error.
- Automated live tests create and delete their own rows next to the samples; the samples are never deleted by tests.
- A new grader account sees none of the samples in My use cases, because they belong to other users.

## Acceptance Criteria
- After running the migration, the manager sees 12 sample use cases on Review, over 5 departments.
- The dashboard shows 17.5 hours per week from 5 In use use cases (3 + 4 + 2 + 3.5 + 5).
- The footer link opens the GitHub repository.
- `npm run build` and `npm test` pass.

## Open Questions
- Create extra fictional employee accounts for more realistic author names? Recommended: no; creating accounts needs
  passwords and is not needed for the requirement.

## Testing Guidelines
Create a test file(s) in the ./tests folder for the new feature and create meaningful tests for the following cases, without going too heavy:
- Live database (skipped without test accounts): the manager sees at least 10 use cases over at least 3 departments.
- The footer link test from `landing-and-auth` keeps passing.
