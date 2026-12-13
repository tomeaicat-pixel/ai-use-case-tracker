// @vitest-environment node
// Live database tests for _specs/dashboard.md: dashboard numbers match the data.
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { accounts, liveReady, login } from './helpers/live'
import { computeDashboardStats, listDashboardUseCases } from '../src/lib/dashboard'
import { createUseCase, listDepartments, reviewUseCase } from '../src/lib/useCases'

async function dashboard(client) {
  const [useCases, departments] = await Promise.all([listDashboardUseCases(client), listDepartments(client)])
  return { useCases, stats: computeDashboardStats(useCases, departments) }
}

describe.skipIf(!liveReady)('Dashboard against the live database', () => {
  let a, manager, useCase

  beforeAll(async () => {
    ;[a, manager] = await Promise.all([login(accounts.a), login(accounts.manager)])
    const departments = await listDepartments(a)
    useCase = await createUseCase(a, {
      title: 'Live test: dashboard hours',
      problem: 'Created by dashboard.live.test.js',
      aiTool: 'Copilot',
      departmentId: departments[0].id,
      hours: '2.5',
    })
  })

  afterAll(async () => {
    if (useCase) await a.from('use_cases').delete().eq('id', useCase.id)
  })

  it('total hours equal a direct sum of In use hours, and status counts add up', async () => {
    const { useCases, stats } = await dashboard(manager)
    const direct = useCases
      .filter((row) => row.status === 'In use')
      .reduce((sum, row) => sum + Number(row.hours_saved_per_week), 0)
    expect(stats.totalHoursInUse).toBeCloseTo(direct, 2)
    const inUseCount = useCases.filter((row) => row.status === 'In use').length
    expect(stats.averageHoursInUse).toBeCloseTo(inUseCount ? direct / inUseCount : 0, 2)
    expect(Object.values(stats.byStatus).reduce((sum, n) => sum + n, 0)).toBe(stats.totalUseCases)
    expect(useCases.some((row) => row.id === useCase.id)).toBe(true)
  })

  it('moving a use case to In use raises the total by its hours, moving it away lowers it', async () => {
    const before = (await dashboard(manager)).stats.totalHoursInUse
    await reviewUseCase(manager, useCase.id, { status: 'In use', comment: '' })
    const during = (await dashboard(manager)).stats.totalHoursInUse
    expect(during).toBeCloseTo(before + 2.5, 2)
    await reviewUseCase(manager, useCase.id, { status: 'Rejected', comment: '' })
    expect((await dashboard(manager)).stats.totalHoursInUse).toBeCloseTo(before, 2)
  })
})
