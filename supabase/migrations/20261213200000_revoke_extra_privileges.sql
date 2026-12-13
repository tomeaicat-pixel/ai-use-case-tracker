-- =============================================================================
-- Remove table privileges the app does not need.
-- Spec: _specs/database-schema-rls.md
--
-- Supabase's default privileges give anon and authenticated TRUNCATE,
-- REFERENCES and TRIGGER on new tables. TRUNCATE bypasses Row Level Security,
-- so we take these away and keep only the grants from the init migration.
-- =============================================================================

revoke truncate, references, trigger
  on public.departments, public.profiles, public.use_cases
  from anon, authenticated;
