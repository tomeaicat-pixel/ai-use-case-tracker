// Data access for use cases and departments.
// Every function takes the Supabase client first, so the screens (which pass the
// app's client) and the automated tests (which pass one client per test user)
// run exactly the same queries. Permissions are enforced by RLS and triggers.
import { AI_TOOLS, STATUSES } from './constants'

const USE_CASE_COLUMNS =
  'id, user_id, title, problem, ai_tool, department_id, hours_saved_per_week, status, manager_comment, created_at, updated_at, departments(name)'

// ---------------------------------------------------------------- validation

/** Returns field -> message. Empty object means valid. */
export function validateUseCase({ title, problem, aiTool, departmentId, hours }) {
  const errors = {}
  if (!title?.trim()) errors.title = 'Enter a title.'
  if (!problem?.trim()) errors.problem = 'Describe the problem it solves.'
  if (!AI_TOOLS.includes(aiTool)) errors.aiTool = 'Choose the AI tool.'
  if (!departmentId) errors.departmentId = 'Choose a department.'
  const text = String(hours ?? '').trim()
  const number = Number(text)
  if (text === '') errors.hours = 'Enter the hours saved per week (0 or more).'
  else if (!Number.isFinite(number) || number < 0) errors.hours = 'Hours must be a number, 0 or more.'
  return errors
}

/**
 * The only fields an author may write. Status, manager comment and author are
 * never included: the database sets and protects them.
 */
export function toUseCasePayload({ title, problem, aiTool, departmentId, hours }) {
  return {
    title: title.trim(),
    problem: problem.trim(),
    ai_tool: aiTool,
    department_id: departmentId,
    hours_saved_per_week: Number(String(hours).trim()),
  }
}

/** Database row -> form values. */
export function toFormValues(row) {
  return {
    title: row?.title ?? '',
    problem: row?.problem ?? '',
    aiTool: row?.ai_tool ?? '',
    departmentId: row?.department_id ?? '',
    hours: row?.hours_saved_per_week != null ? String(row.hours_saved_per_week) : '',
  }
}

export function formatHours(value) {
  const number = Number(value ?? 0)
  return Number.isInteger(number) ? String(number) : number.toFixed(1).replace(/\.0$/, '')
}

// ---------------------------------------------------------------- queries

export async function listDepartments(client) {
  const { data, error } = await client.from('departments').select('id, name').order('name')
  if (error) throw error
  return data
}

/** The given user's own use cases, newest first. */
export async function listMyUseCases(client, userId) {
  const { data, error } = await client
    .from('use_cases')
    .select(USE_CASE_COLUMNS)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

/** Returns the row, or null when it does not exist or RLS hides it. */
export async function getUseCase(client, id) {
  const { data, error } = await client.from('use_cases').select(USE_CASE_COLUMNS).eq('id', id).maybeSingle()
  if (error) {
    // A malformed id (not a uuid) is the same as "not found" for the user.
    if (error.code === '22P02') return null
    throw error
  }
  return data
}

export async function createUseCase(client, values) {
  const { data, error } = await client.from('use_cases').insert(toUseCasePayload(values)).select(USE_CASE_COLUMNS).single()
  if (error) throw error
  return data
}

export async function updateUseCase(client, id, values) {
  const { data, error } = await client
    .from('use_cases')
    .update(toUseCasePayload(values))
    .eq('id', id)
    .select(USE_CASE_COLUMNS)
    .maybeSingle()
  if (error) throw error
  if (!data) throw new Error('This use case no longer exists or you cannot edit it.')
  return data
}

export async function deleteUseCase(client, id) {
  const { data, error } = await client.from('use_cases').delete().eq('id', id).select('id')
  if (error) throw error
  if (!data?.length) throw new Error('This use case no longer exists or you cannot delete it.')
}

// ---------------------------------------------------------------- manager

const REVIEW_COLUMNS = `${USE_CASE_COLUMNS}, profiles(full_name)`

/**
 * Review filters from the page address. Unknown values mean "all".
 * `departments` is the list from listDepartments.
 */
export function readReviewFilters(searchParams, departments = []) {
  const status = searchParams.get('status') ?? ''
  const departmentId = searchParams.get('department') ?? ''
  return {
    status: STATUSES.includes(status) ? status : '',
    departmentId: departments.some((department) => department.id === departmentId) ? departmentId : '',
  }
}

/** All use cases (managers only, enforced by RLS), newest first, with author names. */
export async function listAllUseCases(client, { status = '', departmentId = '' } = {}) {
  let query = client.from('use_cases').select(REVIEW_COLUMNS).order('created_at', { ascending: false })
  if (status) query = query.eq('status', status)
  if (departmentId) query = query.eq('department_id', departmentId)
  const { data, error } = await query
  if (error) throw error
  return data
}

/** Manager review: only status and comment are sent. */
export async function reviewUseCase(client, id, { status, comment }) {
  if (!STATUSES.includes(status)) throw new Error('Choose a valid status.')
  const { data, error } = await client
    .from('use_cases')
    .update({ status, manager_comment: comment?.trim() ? comment.trim() : null })
    .eq('id', id)
    .select(REVIEW_COLUMNS)
    .maybeSingle()
  if (error) throw error
  if (!data) throw new Error('This use case no longer exists or you cannot review it.')
  return data
}

/** Plain-language message for any error thrown above. */
export function friendlyDataError(error) {
  const message = error?.message ?? ''
  if (/failed to fetch|network/i.test(message)) return 'Could not reach the server. Check your connection and try again.'
  if (/jwt|not authenticated|401/i.test(message)) return 'Your session has expired. Please log in again.'
  return message || 'Something went wrong. Please try again.'
}
