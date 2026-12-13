// @vitest-environment node
// Live database tests for _specs/manager-review.md, using the same data functions as the screens.
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { accounts, liveReady, login, userId } from './helpers/live'
import {
  createUseCase,
  getUseCase,
  listAllUseCases,
  listDepartments,
  listMyUseCases,
  reviewUseCase,
} from '../src/lib/useCases'

describe.skipIf(!liveReady)('Manager review against the live database', () => {
  let a, manager, aId, departments, useCase

  beforeAll(async () => {
    ;[a, manager] = await Promise.all([login(accounts.a), login(accounts.manager)])
    aId = await userId(a)
    departments = await listDepartments(a)
    useCase = await createUseCase(a, {
      title: 'Live test: review me',
      problem: 'Created by manager-review.live.test.js',
      aiTool: 'Gemini',
      departmentId: departments[0].id,
      hours: '3',
    })
  })

  afterAll(async () => {
    if (useCase) await a.from('use_cases').delete().eq('id', useCase.id)
  })

  it("sees an employee's new use case with the author's name", async () => {
    const all = await listAllUseCases(manager)
    const found = all.find((row) => row.id === useCase.id)
    expect(found).toBeDefined()
    expect(found.profiles?.full_name).toBeTruthy()
    expect(new Set(all.map((row) => row.user_id)).size).toBeGreaterThan(0)
  })

  it('filters by status and by department', async () => {
    const ideas = await listAllUseCases(manager, { status: 'Idea' })
    expect(ideas.every((row) => row.status === 'Idea')).toBe(true)
    expect(ideas.some((row) => row.id === useCase.id)).toBe(true)

    const inDepartment = await listAllUseCases(manager, { departmentId: departments[0].id })
    expect(inDepartment.every((row) => row.department_id === departments[0].id)).toBe(true)
    expect(inDepartment.some((row) => row.id === useCase.id)).toBe(true)

    const other = await listAllUseCases(manager, { status: 'Idea', departmentId: departments[1].id })
    expect(other.some((row) => row.id === useCase.id)).toBe(false)
  })

  it("sets a status and comment that the employee then sees", async () => {
    const reviewed = await reviewUseCase(manager, useCase.id, { status: 'Testing', comment: '  Try it for two weeks  ' })
    expect(reviewed.status).toBe('Testing')
    expect(reviewed.manager_comment).toBe('Try it for two weeks')

    const mine = await listMyUseCases(a, aId)
    const seen = mine.find((row) => row.id === useCase.id)
    expect(seen.status).toBe('Testing')
    expect(seen.manager_comment).toBe('Try it for two weeks')

    // An empty comment removes it.
    const cleared = await reviewUseCase(manager, useCase.id, { status: 'Testing', comment: '' })
    expect(cleared.manager_comment).toBeNull()
  })

  it("cannot change the content of another user's use case", async () => {
    const { error } = await manager.from('use_cases').update({ title: 'Changed by manager' }).eq('id', useCase.id)
    expect(error).not.toBeNull()
    expect((await getUseCase(a, useCase.id)).title).toBe('Live test: review me')
  })

  it('does not let an employee set a status', async () => {
    await expect(reviewUseCase(a, useCase.id, { status: 'In use', comment: 'me' })).rejects.toThrow()
    expect((await getUseCase(a, useCase.id)).status).toBe('Testing')
  })

  it('shows an employee only their own rows through the review query', async () => {
    const asEmployee = await listAllUseCases(a)
    expect(asEmployee.every((row) => row.user_id === aId)).toBe(true)
  })
})
