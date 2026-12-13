-- Sample data: 12 use cases across all 5 departments, with mixed statuses and manager comments.
-- Authors are the existing project accounts, looked up by email. A sample whose author does not
-- exist, or whose title already exists, is skipped, so running this twice adds nothing.
-- Run in the Supabase SQL editor (auth.uid() is null there, so the protection triggers allow
-- setting status and manager_comment directly).

with samples (author_email, department, title, problem, ai_tool, hours, status, comment, days_ago) as (
  values
    ('test.employee.a@example.com', 'Sales',     'Follow-up emails after sales calls',
     'Writing a personal follow-up after every call took 10-15 minutes each.',
     'ChatGPT', 3.0, 'In use',   'Great result. Please share your prompt with the team.', 30),
    ('test.employee.a@example.com', 'Sales',     'Summarising long RFP documents',
     'Requests for proposal are 40+ pages; finding the key requirements took most of a morning.',
     'Claude',  4.0, 'In use',   'Approved. Always check the summary against the original before bidding.', 26),
    ('test.employee.a@example.com', 'Marketing', 'First drafts of LinkedIn posts',
     'The team posts three times a week and drafting each post from scratch is slow.',
     'Gemini',  1.5, 'Testing',  'Try it for two weeks and compare engagement.', 21),
    ('test.employee.a@example.com', 'Sales',     'Objection-handling practice',
     'New sales reps need practice answering common customer objections.',
     'ChatGPT', 1.0, 'Idea',     null, 5),
    ('test.employee.b@example.com', 'HR',        'Job description drafts',
     'Each new job description took about two hours to write and review.',
     'Copilot', 2.0, 'In use',   'Good. Keep the inclusive-language check in the review step.', 28),
    ('test.employee.b@example.com', 'HR',        'Answering common policy questions',
     'The same leave and expense questions arrive by email every week.',
     'Claude',  2.5, 'Testing',  'Check every answer against the current policy before sending.', 14),
    ('test.employee.b@example.com', 'HR',        'Screening CVs automatically',
     'Hundreds of CVs per opening; reading them all takes days.',
     'Other',   6.0, 'Rejected', 'Not allowed: automated decisions about candidates need a human. Use AI only to summarise.', 18),
    ('test.employee.b@example.com', 'Finance',   'Explaining budget variances',
     'Monthly variance comments for each cost centre are repetitive to write.',
     'Copilot', 2.0, 'Idea',     null, 3),
    ('demo.manager@example.com',    'IT',        'Writing PowerShell scripts for routine tasks',
     'Small admin scripts took an hour each to write and test.',
     'Copilot', 3.5, 'In use',   null, 24),
    ('demo.manager@example.com',    'IT',        'Drafting incident reports',
     'After each outage someone spends an afternoon writing the report.',
     'Claude',  1.5, 'Testing',  'Promising. Make sure no customer data goes into the prompt.', 10),
    ('demo.manager@example.com',    'Finance',   'Invoice data extraction',
     'Supplier invoices arrive as PDFs and are typed in by hand.',
     'Gemini',  5.0, 'In use',   'Saves a lot of time. Spot-check 10% of invoices.', 20),
    ('demo.manager@example.com',    'Marketing', 'Translating product pages',
     'Product pages need German and French versions; agencies take a week.',
     'ChatGPT', 2.0, 'Idea',     null, 2)
)
insert into public.use_cases
  (user_id, department_id, title, problem, ai_tool, hours_saved_per_week, status, manager_comment, created_at)
select p.id, d.id, s.title, s.problem, s.ai_tool, s.hours, s.status, s.comment, now() - make_interval(days => s.days_ago)
from samples s
join auth.users u      on lower(u.email) = s.author_email
join public.profiles p on p.id = u.id
join public.departments d on d.name = s.department
where not exists (select 1 from public.use_cases x where x.title = s.title);

-- Check: should show 12 rows over 5 departments.
select d.name as department, uc.status, count(*) as use_cases, sum(uc.hours_saved_per_week) as hours
from public.use_cases uc join public.departments d on d.id = uc.department_id
group by d.name, uc.status
order by d.name, uc.status;
