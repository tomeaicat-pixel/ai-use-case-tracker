# Spec for landing-and-auth

branch: claude/feature/landing-and-auth

## Summary
Create the web app itself and put it online. This feature sets up the Vite + React + Tailwind project, connects it to the
existing Supabase database (anon key only), and adds a public landing page, sign-up, log-in and log-out. Pages for logged-in
users are protected: visiting one while logged out sends the user to the log-in page. A shared layout with a header
(navigation, user name, log-out) and a footer with the GitHub repository link is added now, so later features only add pages.

The app is deployed to Netlify from `main`, with automatic deploys on every merge, so problems show up on day one
(course step 4). The test runner (Vitest) is added here, which also makes the database tests from the previous
feature runnable. Covers the overview sections "Public pages", "Authentication", "Other" (footer) and "Stack and hosting".

## Functional Requirements
- **Project setup**
  - Vite + React (JavaScript), React Router, Tailwind CSS, supabase-js, Vitest.
  - One shared Supabase client, configured from `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
  - If either variable is missing, the app shows a clear configuration message instead of a blank page.
  - `public/_redirects` contains `/* /index.html 200`, so refreshing any route works on Netlify.
  - `npm run dev`, `npm run build`, `npm run preview` and `npm test` work as listed in CLAUDE.md.
- **Landing page (`/`, public)**
  - Explains in a few lines what the app does: employees log AI use cases, managers review them, the company sees hours saved per week.
  - Shows the full log-in form and the demo manager box right next to the intro, plus a link to sign up.
  - A logged-in user who opens `/` sees a button to go to their use cases instead of the log-in form.
- **Sign-up page (`/signup`, public)**
  - Fields: full name (required), email (required), password (required, at least 6 characters), department (required dropdown loaded from the database).
  - Full name and department are sent with the sign-up so the database creates the profile.
  - There is no way to choose a role.
  - After a successful sign-up the user is logged in and taken to My use cases.
  - Errors (email already used, weak password, network error) are shown in plain language next to the form.
- **Log-in page (`/login`, public)**
  - Email and password fields.
  - Shows the demo manager's email and password in a clearly marked box, for the grader.
  - After a successful log-in the user goes to the page they originally asked for, or to My use cases.
  - Wrong email or password shows a clear error message.
  - Link to the sign-up page; the sign-up page links back to log-in.
- **Log-out**
  - A log-out button in the header for logged-in users. After log-out the user is on the landing page and protected pages are no longer reachable.
- **Protected routes**
  - `/my-use-cases` (all logged-in users), `/review` and `/dashboard` (managers only).
  - Logged-out visitors are redirected to `/login`, and back to the requested page after logging in.
  - An employee opening a manager page sees a short "managers only" message with a link back to My use cases. (The database is what actually protects the data.)
  - In this feature these pages are simple placeholders; later features fill them in.
- **Layout**
  - Header: app name (link to `/`), navigation links for the current role (My use cases; plus Review and Dashboard for managers), the user's full name and role, and Log out.
  - Footer on every page with a link to https://github.com/tomeaicat-pixel/ai-use-case-tracker.
  - Readable on phone and desktop widths.
- **Session**
  - The logged-in state survives a page refresh.
  - The user's profile (full name, role, department) is loaded after log-in and used by the header and route checks.
  - While the session is still loading, a loading state is shown instead of a flash of the log-in page.
- **Deployment**
  - A Netlify site connected to the GitHub repository, building from `main` on every merge.
  - Netlify environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` set in the site settings (anon key only, never the service_role key).
  - Supabase Authentication "Site URL" set to the Netlify URL.
  - A demo manager account is created through the live sign-up, then its role is set to `manager` in the Supabase Table Editor. Its credentials are the ones shown on the log-in page.

## Possible Edge Cases 
- Departments fail to load on the sign-up page: the form shows an error and a retry, instead of an empty dropdown.
- A user signs up with an email that already exists: a clear message, no crash.
- A user whose profile row is missing or has no department (for example, created before the trigger): the app still loads and treats them as an employee.
- A user's role is changed in the dashboard while they are logged in: the new role applies after a refresh or the next log-in.
- Double-clicking the submit button does not create two requests.
- An expired session: the user is sent to the log-in page instead of seeing errors.
- Logged-in user opens `/login` or `/signup`: redirected to My use cases.
- Unknown URL: a simple "page not found" page with a link home, without a Netlify 404.
- Refreshing `/my-use-cases`, `/review` or `/dashboard` on Netlify loads the app, not a 404.
- Missing environment variables in a build: the configuration message is shown, and no secret values are printed.

## Acceptance Criteria 
- The live Netlify URL opens over https and the landing page and log-in page load without console errors.
- A new user can sign up with full name, email, password and department, lands on My use cases, and a profile row with role `employee` and the chosen department exists in Supabase.
- The user can log out, and can log in again with the same email and password.
- Visiting `/my-use-cases` while logged out redirects to `/login`; after logging in the user is returned to `/my-use-cases`.
- The log-in page shows the demo manager's email and password, and logging in with them shows the Review and Dashboard links.
- An employee does not see the Review and Dashboard links, and opening `/review` directly shows the "managers only" message.
- Refreshing any page on the live site does not return a 404.
- The footer on every page links to the GitHub repository.
- `npm run build` and `npm test` pass locally.
- Netlify deploys automatically after the pull request is merged to `main`.
- From the browser console, as a logged-in employee, the security checks from the database spec fail as expected (another user's use case is not readable, own status cannot be changed, own role cannot be changed).

## Open Questions 
Resolved on 2026-12-13 against the course's evaluation checklist ("Submission and evaluation" in the project PDF):
- **Demo manager credentials.** The checklist requires the log-in page to show the demo manager's email and password, and the grader logs in with them. Use a demo-only email and a password used nowhere else, shown on the log-in page. **Yes.**
- **Landing page vs. log-in page.** The first check is "The URL opens over https and the log-in page loads without errors". So the grader must see the log-in form as soon as the URL opens. **Decision: the landing page at `/` shows the short product intro next to the full log-in form and the demo manager box.** `/login` shows the same form on its own, used for redirects.
- **Netlify site name.** Try `ai-use-case-tracker` first and use the closest free name if it is taken. The final URL goes into CLAUDE.md and the Supabase Site URL.
- **Live totals on the landing page.** No. They would need public read access to data, and the checklist does not ask for them.
- **Department required at sign-up.** Yes. The grader creates their own employee account through sign-up, and their use cases default to their department.

Checklist items this feature must already pass: https + log-in page loads; sign up, log in, log out; refreshing any page does not 404; footer links to the GitHub repository; demo manager can log in.

## Testing Guidelines
Create a test file(s) in the ./tests folder for the new feature and create meaningful tests for the following cases, without going too heavy:
- The route guard sends a logged-out visitor to the log-in page and remembers the requested page.
- The route guard shows the "managers only" message to an employee on a manager page, and lets a manager through.
- The sign-up form validation: required fields, password length, and that no role is ever sent.
- The header shows Review and Dashboard links only for a manager.
- The footer contains the GitHub repository link.
- The existing database tests from the previous feature now run with Vitest (and are skipped cleanly when test accounts are not configured).
