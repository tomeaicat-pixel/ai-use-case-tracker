// @vitest-environment node
// Live check for _specs/seed-and-footer.md: the course needs >= 10 sample use cases over >= 3 departments.
import { describe, it, expect } from 'vitest'
import { accounts, liveReady, login } from './helpers/live'
import { listAllUseCases } from '../src/lib/useCases'

describe.skipIf(!liveReady)('Sample data in the live database', () => {
  it('has at least 10 use cases over at least 3 departments', async () => {
    const manager = await login(accounts.manager)
    const all = (await listAllUseCases(manager)).filter((row) => !row.title.startsWith('Live test:'))
    expect(all.length).toBeGreaterThanOrEqual(10)
    expect(new Set(all.map((row) => row.department_id)).size).toBeGreaterThanOrEqual(3)
  })
})
