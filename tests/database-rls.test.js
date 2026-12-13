// @vitest-environment node
// Database permission tests for _specs/database-schema-rls.md
//
// These run against the real Supabase project with the anon key only, logged in
// as test accounts. Put the values in .env.local (git-ignored); see .env.example.
// Without them, the whole suite is skipped.
//
// Needed accounts (create them by signing up in the app; set the manager's role
// to 'manager' in the Supabase Table Editor):
//   TEST_EMPLOYEE_A_*  an employee
//   TEST_EMPLOYEE_B_*  a second employee
//   TEST_MANAGER_*     a manager

import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { createClient } from '@supabase/supabase-js'
import { loadEnv } from 'vite'

const env = loadEnv('test', process.cwd(), '')
const url = env.VITE_SUPABASE_URL
const anonKey = env.VITE_SUPABASE_ANON_KEY

const accounts = {
  a: [env.TEST_EMPLOYEE_A_EMAIL, env.TEST_EMPLOYEE_A_PASSWORD],
  b: [env.TEST_EMPLOYEE_B_EMAIL, env.TEST_EMPLOYEE_B_PASSWORD],
  manager: [env.TEST_MANAGER_EMAIL, env.TEST_MANAGER_PASSWORD],
}

const ready = Boolean(url && anonKey && Object.values(accounts).flat().every(Boolean))
if (!ready) {
  console.warn(
    '[database-rls] Skipped: set VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY and the TEST_* accounts in .env.local',
  )
}

function newClient() {
  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

async function login([email, password]) {
  const client = newClient()
  const { error } = await client.auth.signInWithPassword({ email, password })
  if (error) throw new Error(`Login failed for ${email}: ${error.message}`)
  return client
}

describe.skipIf(!ready)('database rules', () => {
  let a, b, manager, departmentId, useCase

  beforeAll(async () => {
    ;[a, b, manager] = await Promise.all([login(accounts.a), login(accounts.b), login(accounts.manager)])

    const { data: dept, error: deptError } = await a.from('departments').select('id').limit(1).single()
    if (deptError) throw deptError
    departmentId = dept.id

    // Tries to sneak in a status and comment: both must be ignored.
    const { data, error } = await a
      .from('use_cases')
      .insert({
        title: 'RLS test use case',
        problem: 'Created by the automated database tests',
        ai_tool: 'Claude',
        department_id: departmentId,
        hours_saved_per_week: 2,
        status: 'In use',
        manager_comment: 'not allowed',
      })
      .select()
      .single()
    if (error) throw error
    useCase = data
  })

  afterAll(async () => {
    if (useCase) await a.from('use_cases').delete().eq('id', useCase.id)
  })

  it('stores a new employee use case as Idea with no comment', () => {
    expect(useCase.status).toBe('Idea')
    expect(useCase.manager_comment).toBeNull()
  })

  it('lets the employee read and edit their own use case', async () => {
    const { data, error } = await a
      .from('use_cases')
      .update({ title: 'RLS test use case (edited)', hours_saved_per_week: 3 })
      .eq('id', useCase.id)
      .select()
      .single()
    expect(error).toBeNull()
    expect(data.title).toBe('RLS test use case (edited)')
    expect(Number(data.hours_saved_per_week)).toBe(3)
  })

  it('blocks the employee from changing status on their own use case', async () => {
    const { error } = await a.from('use_cases').update({ status: 'In use' }).eq('id', useCase.id)
    expect(error).not.toBeNull()
  })

  it('blocks the employee from changing the manager comment on their own use case', async () => {
    const { error } = await a.from('use_cases').update({ manager_comment: 'self review' }).eq('id', useCase.id)
    expect(error).not.toBeNull()
  })

  it('hides the use case from another employee and blocks their update and delete', async () => {
    const read = await b.from('use_cases').select('id').eq('id', useCase.id)
    expect(read.data).toEqual([])

    const update = await b.from('use_cases').update({ title: 'hacked' }).eq('id', useCase.id).select()
    expect(update.data ?? []).toEqual([])

    const del = await b.from('use_cases').delete().eq('id', useCase.id).select()
    expect(del.data ?? []).toEqual([])

    const check = await a.from('use_cases').select('title').eq('id', useCase.id).single()
    expect(check.data.title).not.toBe('hacked')
  })

  it('blocks an employee from making themselves a manager', async () => {
    const { data: { user } } = await a.auth.getUser()
    const { error } = await a.from('profiles').update({ role: 'manager' }).eq('id', user.id)
    expect(error).not.toBeNull()
  })

  it('lets the manager read all use cases with the author name', async () => {
    const { data, error } = await manager
      .from('use_cases')
      .select('id, profiles(full_name)')
      .eq('id', useCase.id)
    expect(error).toBeNull()
    expect(data).toHaveLength(1)
    expect(data[0].profiles.full_name).toBeTruthy()
  })

  it('lets the manager change status and comment, visible to the employee', async () => {
    const { error } = await manager
      .from('use_cases')
      .update({ status: 'Testing', manager_comment: 'Looks promising' })
      .eq('id', useCase.id)
    expect(error).toBeNull()

    const { data } = await a.from('use_cases').select('status, manager_comment').eq('id', useCase.id).single()
    expect(data).toEqual({ status: 'Testing', manager_comment: 'Looks promising' })
  })

  it("blocks the manager from changing the content of someone else's use case", async () => {
    const { error } = await manager.from('use_cases').update({ title: 'Manager edit' }).eq('id', useCase.id)
    expect(error).not.toBeNull()
  })

  it('shows nothing to a logged-out visitor except department names', async () => {
    const anon = newClient()
    const useCases = await anon.from('use_cases').select('id')
    const profiles = await anon.from('profiles').select('id')
    const departments = await anon.from('departments').select('name')
    expect(useCases.data ?? []).toEqual([])
    expect(profiles.data ?? []).toEqual([])
    expect(departments.data.length).toBeGreaterThanOrEqual(5)
  })

  it('lets the employee delete their own use case', async () => {
    const { data: extra } = await a
      .from('use_cases')
      .insert({ title: 'To delete', problem: 'Delete test', ai_tool: 'Other', department_id: departmentId })
      .select()
      .single()
    const { data, error } = await a.from('use_cases').delete().eq('id', extra.id).select()
    expect(error).toBeNull()
    expect(data).toHaveLength(1)
  })
})
