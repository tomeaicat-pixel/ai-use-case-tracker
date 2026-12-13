// @vitest-environment node
// Live database tests for _specs/my-use-cases.md, using the same data functions as the screens.
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { accounts, liveReady, login, userId } from './helpers/live'
import {
  createUseCase,
  deleteUseCase,
  getUseCase,
  listDepartments,
  listMyUseCases,
  updateUseCase,
} from '../src/lib/useCases'

describe.skipIf(!liveReady)('My use cases against the live database', () => {
  let a, b, aId, departments
  const created = []

  beforeAll(async () => {
    ;[a, b] = await Promise.all([login(accounts.a), login(accounts.b)])
    aId = await userId(a)
    departments = await listDepartments(a)
  })

  afterAll(async () => {
    for (const id of created) await a.from('use_cases').delete().eq('id', id)
  })

  it('creates a use case with status Idea that appears first in My use cases', async () => {
    const row = await createUseCase(a, {
      title: 'Live test: proposal drafts',
      problem: 'Created by my-use-cases.live.test.js',
      aiTool: 'ChatGPT',
      departmentId: departments[0].id,
      hours: '2',
    })
    created.push(row.id)
    expect(row.status).toBe('Idea')
    expect(row.user_id).toBe(aId)

    const mine = await listMyUseCases(a, aId)
    expect(mine[0].id).toBe(row.id)
    expect(mine.every((useCase) => useCase.user_id === aId)).toBe(true)
  })

  it('edits the use case', async () => {
    const updated = await updateUseCase(a, created[0], {
      title: 'Live test: proposal drafts (edited)',
      problem: 'Edited',
      aiTool: 'Claude',
      departmentId: departments[1].id,
      hours: '4.5',
    })
    expect(updated.title).toBe('Live test: proposal drafts (edited)')
    expect(updated.ai_tool).toBe('Claude')
    expect(Number(updated.hours_saved_per_week)).toBe(4.5)
    expect(updated.status).toBe('Idea')
  })

  it('hides the use case from another employee', async () => {
    const bId = await userId(b)
    expect(await getUseCase(b, created[0])).toBeNull()
    const bList = await listMyUseCases(b, bId)
    expect(bList.find((useCase) => useCase.id === created[0])).toBeUndefined()
    // Even asking for A's list as B returns nothing.
    expect(await listMyUseCases(b, aId)).toEqual([])
    await expect(deleteUseCase(b, created[0])).rejects.toThrow()
  })

  it('deletes the use case', async () => {
    await deleteUseCase(a, created[0])
    expect(await getUseCase(a, created[0])).toBeNull()
    created.shift()
  })

  it('treats a malformed id as not found', async () => {
    expect(await getUseCase(a, 'not-a-uuid')).toBeNull()
  })
})
