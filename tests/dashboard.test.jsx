// Tests for _specs/dashboard.md (no network). Follows .claude/skills/new-dashboard-card/SKILL.md.
import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { computeDashboardStats } from '../src/lib/dashboard'
import { DashboardView } from '../src/pages/DashboardPage'

const departments = [
  { id: 'd-sales', name: 'Sales' },
  { id: 'd-hr', name: 'HR' },
  { id: 'd-it', name: 'IT' },
]

const row = (status, ai_tool, hours, department_id) => ({ status, ai_tool, hours_saved_per_week: hours, department_id })

const sample = [
  row('In use', 'ChatGPT', 2, 'd-sales'),
  row('In use', 'Claude', '1.5', 'd-sales'), // numeric may arrive as a string
  row('In use', 'Claude', 4, 'd-hr'),
  row('In use', 'Gemini', 0, 'd-hr'),
  row('Testing', 'Claude', 10, 'd-sales'), // not counted in hours
  row('Rejected', 'ChatGPT', 20, 'd-hr'), // not counted in hours
  row('Idea', 'Claude', 3, 'd-it'), // not counted in hours
]

describe('computeDashboardStats', () => {
  const stats = computeDashboardStats(sample, departments)

  it('totals hours from In use only', () => {
    // 2 + 1.5 + 4 + 0 = 7.5
    expect(stats.totalHoursInUse).toBe(7.5)
    expect(stats.inUseCount).toBe(4)
    expect(stats.totalUseCases).toBe(7)
  })

  it('counts every status, including zeros, adding up to the total', () => {
    expect(stats.byStatus).toEqual({ Idea: 1, Testing: 1, 'In use': 4, Rejected: 1 })
    expect(computeDashboardStats([], departments).byStatus).toEqual({ Idea: 0, Testing: 0, 'In use': 0, Rejected: 0 })
  })

  it('sums hours by department (In use only), with zeros, highest first', () => {
    // HR 4 + 0 = 4; Sales 2 + 1.5 = 3.5; IT 0
    expect(stats.hoursByDepartment.map((d) => [d.name, d.inUse, d.hours])).toEqual([
      ['HR', 2, 4],
      ['Sales', 2, 3.5],
      ['IT', 0, 0],
    ])
    const departmentTotal = stats.hoursByDepartment.reduce((sum, d) => sum + d.hours, 0)
    expect(departmentTotal).toBe(stats.totalHoursInUse)
  })

  it('ranks AI tools by number of use cases, all five listed', () => {
    // Claude 4, ChatGPT 2, Gemini 1, Copilot 0, Other 0 (ties keep the usual tool order)
    expect(stats.tools.map((t) => [t.tool, t.count])).toEqual([
      ['Claude', 4],
      ['ChatGPT', 2],
      ['Gemini', 1],
      ['Copilot', 0],
      ['Other', 0],
    ])
    // Claude hours: 1.5 + 4 (In use only) = 5.5
    expect(stats.tools[0].hours).toBe(5.5)
  })

  it('averages hours per In use use case', () => {
    // (2 + 1.5 + 4 + 0) / 4 In use = 7.5 / 4 = 1.875 -> 1.88; Testing 10 and Rejected 20 excluded
    expect(stats.averageHoursInUse).toBe(1.88)
    expect(computeDashboardStats([row('Testing', 'Claude', 5, 'd-it')], departments).averageHoursInUse).toBe(0)
    expect(computeDashboardStats([], departments).averageHoursInUse).toBe(0)
  })

  it('adds decimals exactly', () => {
    const exact = computeDashboardStats([row('In use', 'Other', 0.1, 'd-it'), row('In use', 'Other', 0.2, 'd-it')], departments)
    expect(exact.totalHoursInUse).toBe(0.3)
  })
})

describe('dashboard page', () => {
  it('shows the calculated numbers', () => {
    render(<DashboardView stats={computeDashboardStats(sample, departments)} />)

    const totals = screen.getByRole('region', { name: 'Totals' })
    expect(within(totals).getByText('7.5')).toBeInTheDocument()
    expect(within(totals).getByText('From 4 use cases with status In use')).toBeInTheDocument()
    expect(within(totals).getByText('7')).toBeInTheDocument()
    // Average card: 1.88 formatted with one decimal
    expect(within(totals).getByText('Average hours per In use use case')).toBeInTheDocument()
    expect(within(totals).getByText('1.9')).toBeInTheDocument()

    const departmentTable = screen.getByRole('region', { name: 'Hours saved per week by department' })
    const hrRow = within(departmentTable).getByRole('row', { name: /HR/ })
    expect(within(hrRow).getByText('4')).toBeInTheDocument()
    const totalRow = within(departmentTable).getByRole('row', { name: /Total/ })
    expect(within(totalRow).getByText('7.5')).toBeInTheDocument()

    const toolRows = within(screen.getByRole('region', { name: 'Most used AI tools' })).getAllByRole('row')
    expect(toolRows[1]).toHaveTextContent('Claude')
  })

  it('explains the empty state', () => {
    render(<DashboardView stats={computeDashboardStats([], departments)} />)
    expect(screen.getByText(/No use cases yet/)).toBeInTheDocument()
  })
})
