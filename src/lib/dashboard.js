// Dashboard numbers. See .claude/skills/new-dashboard-card/SKILL.md before adding one.
// Rules: hours count only "In use"; counts include every status; zeros are shown.
import { AI_TOOLS, STATUSES } from './constants'

export const COUNTED_STATUS = 'In use'

export const DASHBOARD_COLUMNS = 'id, status, ai_tool, hours_saved_per_week, department_id, departments(name)'

/** Every use case the user may see (all of them for a manager, enforced by RLS). */
export async function listDashboardUseCases(client) {
  const { data, error } = await client.from('use_cases').select(DASHBOARD_COLUMNS)
  if (error) throw error
  return data
}

// Sum without floating-point noise (0.1 + 0.2), keeping two decimals.
function add(a, b) {
  return Math.round((a + b) * 100) / 100
}

/**
 * Pure calculation for every dashboard card and table.
 * @param useCases rows with status, ai_tool, hours_saved_per_week, department_id, departments.name
 * @param departments rows from the departments table ({ id, name })
 */
export function computeDashboardStats(useCases = [], departments = []) {
  const counted = (row) => row.status === COUNTED_STATUS
  const hoursOf = (row) => (counted(row) ? Number(row.hours_saved_per_week) || 0 : 0)

  const byStatus = Object.fromEntries(STATUSES.map((status) => [status, 0]))
  for (const row of useCases) if (row.status in byStatus) byStatus[row.status] += 1

  // Departments: start from the full list so zeros show, then add any department only known from a row.
  const departmentMap = new Map(departments.map((d) => [d.id, { id: d.id, name: d.name, inUse: 0, hours: 0 }]))
  for (const row of useCases) {
    if (!departmentMap.has(row.department_id)) {
      departmentMap.set(row.department_id, {
        id: row.department_id,
        name: row.departments?.name ?? 'Unknown department',
        inUse: 0,
        hours: 0,
      })
    }
    if (counted(row)) {
      const entry = departmentMap.get(row.department_id)
      entry.inUse += 1
      entry.hours = add(entry.hours, hoursOf(row))
    }
  }
  const hoursByDepartment = [...departmentMap.values()].sort(
    (a, b) => b.hours - a.hours || a.name.localeCompare(b.name),
  )

  const toolMap = new Map(AI_TOOLS.map((tool) => [tool, { tool, count: 0, hours: 0 }]))
  for (const row of useCases) {
    if (!toolMap.has(row.ai_tool)) continue
    const entry = toolMap.get(row.ai_tool)
    entry.count += 1
    entry.hours = add(entry.hours, hoursOf(row))
  }
  const tools = [...toolMap.values()].sort(
    (a, b) => b.count - a.count || AI_TOOLS.indexOf(a.tool) - AI_TOOLS.indexOf(b.tool),
  )

  const inUseCount = byStatus[COUNTED_STATUS]
  const totalHoursInUse = useCases.reduce((sum, row) => add(sum, hoursOf(row)), 0)

  return {
    totalUseCases: useCases.length,
    inUseCount,
    totalHoursInUse,
    // Two decimals here; formatHours shows one on screen. 0 when nothing is In use.
    averageHoursInUse: inUseCount ? Math.round((totalHoursInUse / inUseCount) * 100) / 100 : 0,
    byStatus,
    hoursByDepartment,
    tools,
  }
}
