// Shared helpers for tests that run against the live Supabase project.
// Values come from .env / .env.local (git-ignored). Without them, live suites skip.
import { createClient } from '@supabase/supabase-js'
import { loadEnv } from 'vite'

export const env = loadEnv('test', process.cwd(), '')

export const accounts = {
  a: [env.TEST_EMPLOYEE_A_EMAIL, env.TEST_EMPLOYEE_A_PASSWORD],
  b: [env.TEST_EMPLOYEE_B_EMAIL, env.TEST_EMPLOYEE_B_PASSWORD],
  manager: [env.TEST_MANAGER_EMAIL, env.TEST_MANAGER_PASSWORD],
}

export const liveReady = Boolean(
  env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY && Object.values(accounts).flat().every(Boolean),
)

export function newClient() {
  return createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

export async function login([email, password]) {
  const client = newClient()
  const { error } = await client.auth.signInWithPassword({ email, password })
  if (error) throw new Error(`Login failed for ${email}: ${error.message}`)
  return client
}

export async function userId(client) {
  const { data } = await client.auth.getUser()
  return data.user.id
}
