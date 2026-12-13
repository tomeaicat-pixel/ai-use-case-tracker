// @vitest-environment node
// End-to-end walk through the course's grading checklist (_specs/00-project-overview.md), against the live
// database with the same data functions the screens use. Test employee B plays the grader.
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { accounts, liveReady, login, userId } from './helpers/live'
import {
  createUseCase,
  deleteUseCase,
  getUseCase,
  listAllUseCases,
  listDepartments,
  listMyUseCases,
  reviewUseCase,
  updateUseCase,
} from '../src/lib/useCases'
import { computeDashboardStats, listDashboardUseCases } from '../src/lib/dashboard'

describe.skipIf(!liveReady)('Grading checklist (live)', () => {
  let grader, graderId, manager, departments, mine
  const cleanup = []

  beforeAll(async () => {
    ;[grader, manager] = await Promise.all([login(accounts.b), login(accounts.manager)])
    graderId = await userId(grader)
    departments = await listDepartments(grader)
  })

  afterAll(async () => {
    for (const id of cleanup) await grader.from('use_cases').delete().eq('id', id)
  })

  it('employee creates a use case; it appears in My use cases with status Idea', async () => {
    mine = await createUseCase(grader, {
      title: 'Live test: grader use case',
      problem: 'Created by grading-checklist.live.test.js',
      aiTool: 'Claude',
      departmentId: departments.find((d) => d.name === 'Marketing').id,
      hours: '6',
    })
    cleanup.push(mine.id)
    const list = await listMyUseCases(grader, graderId)
    expect(list[0]).toMatchObject({ id: mine.id, status: 'Idea' })
  })

  it('employee edits and deletes their own use case', async () => {
    const edited = await updateUseCase(grader, mine.id, {
      title: 'Live test: grader use case (edited)',
      problem: 'Edited',
      aiTool: 'Claude',
      departmentId: mine.department_id,
      hours: '6',
    })
    expect(edited.title).toBe('Live test: grader use case (edited)')

    const temporary = await createUseCase(grader, {
      title: 'Live test: grader delete me',
      problem: 'x',
      aiTool: 'Other',
      departmentId: departments[0].id,
      hours: '0',
    })
    await deleteUseCase(grader, temporary.id)
    expect(await getUseCase(grader, temporary.id)).toBeNull()
  })

  it('employee does not see use cases created by other users', async () => {
    const visible = await listAllUseCases(grader) // even the "all" query returns only own rows
    expect(visible.every((row) => row.user_id === graderId)).toBe(true)
    const others = (await listAllUseCases(manager)).filter((row) => row.user_id !== graderId)
    expect(others.length).toBeGreaterThan(0)
    expect(await getUseCase(grader, others[0].id)).toBeNull()
  })

  it("manager sees all use cases, including the grader's", async () => {
    const all = await listAllUseCases(manager)
    expect(all.some((row) => row.id === mine.id)).toBe(true)
    expect(new Set(all.map((row) => row.user_id)).size).toBeGreaterThanOrEqual(2)
  })

  it('manager filters by status and department, changes the status and adds a comment', async () => {
    const filtered = await listAllUseCases(manager, { status: 'Idea', departmentId: mine.department_id })
    expect(filtered.some((row) => row.id === mine.id)).toBe(true)
    expect(filtered.every((row) => row.status === 'Idea' && row.department_id === mine.department_id)).toBe(true)

    const reviewed = await reviewUseCase(manager, mine.id, { status: 'In use', comment: 'Approved for the team' })
    expect(reviewed).toMatchObject({ status: 'In use', manager_comment: 'Approved for the team' })
  })

  it('back in the employee account, the new status and comment are visible', async () => {
    const row = (await listMyUseCases(grader, graderId)).find((r) => r.id === mine.id)
    expect(row).toMatchObject({ status: 'In use', manager_comment: 'Approved for the team' })
  })

  it('dashboard numbers match the data', async () => {
    const [rows, allDepartments] = await Promise.all([listDashboardUseCases(manager), listDepartments(manager)])
    const stats = computeDashboardStats(rows, allDepartments)
    const inUse = rows.filter((r) => r.status === 'In use')
    expect(stats.inUseCount).toBe(inUse.length)
    expect(stats.totalHoursInUse).toBeCloseTo(inUse.reduce((s, r) => s + Number(r.hours_saved_per_week), 0), 2)
    const marketing = stats.hoursByDepartment.find((d) => d.id === mine.department_id)
    const marketingDirect = inUse
      .filter((r) => r.department_id === mine.department_id)
      .reduce((s, r) => s + Number(r.hours_saved_per_week), 0)
    expect(marketing.hours).toBeCloseTo(marketingDirect, 2)
    expect(marketing.hours).toBeGreaterThanOrEqual(6)
  })

  it('employee can log out', async () => {
    const { error } = await grader.auth.signOut()
    expect(error).toBeNull()
    expect((await grader.auth.getSession()).data.session).toBeNull()
    // Log back in for clean-up.
    grader = await login(accounts.b)
  })
})
