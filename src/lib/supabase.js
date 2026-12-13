import { createClient } from '@supabase/supabase-js'

// The only Supabase client in the app. Uses the anon (publishable) key only:
// every permission rule is enforced by RLS and triggers in the database.
const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isSupabaseConfigured = Boolean(url && anonKey)

export const supabase = isSupabaseConfigured ? createClient(url, anonKey) : null
