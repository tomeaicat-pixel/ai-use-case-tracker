# Spec for show-password

branch: claude/feature/show-password

## Summary
Add an eye button to the password fields on the log-in and sign-up forms, so a user can check that they typed their
password correctly. Requested by the project owner after testing sign-up.

## Functional Requirements
- The password field on the log-in form (landing page and `/login`) and on the sign-up form has an eye button inside the
  field, on the right.
- The password is hidden by default. Clicking the eye shows it as plain text; clicking again hides it.
- The icon changes between "eye" (show) and "eye with a line" (hide).
- The button has an accessible name that says what it does ("Show password" / "Hide password") and reports its state to
  screen readers.
- The button works with the keyboard (Tab to it, Enter or Space) and never submits the form.
- Showing the password does not change its value, the cursor stays usable, and browser password managers keep working.
- One shared component is used by both forms, so they look and behave the same.

## Possible Edge Cases
- "Fill in the demo manager" fills the password while it is hidden or shown: it follows the current eye state.
- Very long passwords: the text does not run under the eye button.
- Submitting while the password is shown works the same as while hidden.
- After a failed log-in, the field keeps its current shown/hidden state.

## Acceptance Criteria
- On the log-in and sign-up forms, clicking the eye reveals the typed password, and clicking again hides it.
- Pressing the eye does not submit the form.
- `npm run build` and `npm test` pass.

## Open Questions
- Hide the password again automatically after submit? Recommended: no; keep it simple, the user controls it.

## Testing Guidelines
Create a test file(s) in the ./tests folder for the new feature and create meaningful tests for the following cases, without going too heavy:
- The field starts hidden; clicking "Show password" makes it visible text; clicking "Hide password" hides it again.
- Clicking the eye does not submit the log-in form.
- Both the log-in and sign-up forms render the eye button.
