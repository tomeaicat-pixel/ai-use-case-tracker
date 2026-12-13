// Tests for _specs/my-use-cases.md (no network)
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import UseCaseList from '../src/components/UseCaseList'
import { formatHours, toFormValues, toUseCasePayload, validateUseCase } from '../src/lib/useCases'

const valid = { title: 'Email drafts', problem: 'Writing follow-ups', aiTool: 'Claude', departmentId: 'd1', hours: '2.5' }

describe('use case form rules', () => {
  it('accepts a complete form, including 0 hours', () => {
    expect(validateUseCase(valid)).toEqual({})
    expect(validateUseCase({ ...valid, hours: '0' })).toEqual({})
  })

  it('requires title, problem, AI tool, department and hours', () => {
    const errors = validateUseCase({ title: '  ', problem: '', aiTool: '', departmentId: '', hours: '' })
    expect(Object.keys(errors).sort()).toEqual(['aiTool', 'departmentId', 'hours', 'problem', 'title'])
  })

  it('rejects negative or non-numeric hours and unknown tools', () => {
    expect(validateUseCase({ ...valid, hours: '-1' }).hours).toBeTruthy()
    expect(validateUseCase({ ...valid, hours: 'abc' }).hours).toBeTruthy()
    expect(validateUseCase({ ...valid, aiTool: 'Siri' }).aiTool).toBeTruthy()
  })

  it('never sends status, manager comment or author', () => {
    const payload = toUseCasePayload({ ...valid, status: 'In use', manager_comment: 'x', user_id: 'someone' })
    expect(payload).toEqual({
      title: 'Email drafts',
      problem: 'Writing follow-ups',
      ai_tool: 'Claude',
      department_id: 'd1',
      hours_saved_per_week: 2.5,
    })
  })

  it('round-trips a row into form values and formats hours', () => {
    expect(toFormValues({ title: 't', problem: 'p', ai_tool: 'Gemini', department_id: 'd2', hours_saved_per_week: 3 })).toEqual({
      title: 't',
      problem: 'p',
      aiTool: 'Gemini',
      departmentId: 'd2',
      hours: '3',
    })
    expect(formatHours(4)).toBe('4')
    expect(formatHours('1.5')).toBe('1.5')
  })
})

describe('My use cases list', () => {
  const rows = [
    {
      id: '1',
      title: 'Meeting notes',
      problem: 'Summaries took an hour',
      ai_tool: 'Copilot',
      hours_saved_per_week: 3,
      status: 'Testing',
      manager_comment: 'Try it with the sales team',
      departments: { name: 'Sales' },
    },
    { id: '2', title: 'Report drafts', problem: 'Monthly reports', ai_tool: 'ChatGPT', hours_saved_per_week: 1.5, status: 'Idea', manager_comment: null, departments: { name: 'Finance' } },
  ]

  function renderList(useCases) {
    return render(
      <MemoryRouter>
        <UseCaseList useCases={useCases} onDelete={vi.fn()} />
      </MemoryRouter>,
    )
  }

  it('shows title, AI tool, hours, status and the manager comment', () => {
    renderList(rows)
    expect(screen.getByRole('heading', { name: 'Meeting notes' })).toBeInTheDocument()
    expect(screen.getByText('Copilot')).toBeInTheDocument()
    expect(screen.getByText('3')).toBeInTheDocument()
    expect(screen.getByText('Testing')).toBeInTheDocument()
    expect(screen.getByText('Try it with the sales team')).toBeInTheDocument()
    expect(screen.getByText('Idea')).toBeInTheDocument()
    expect(screen.getByText('1.5')).toBeInTheDocument()
    expect(screen.getAllByText('Manager comment')).toHaveLength(1)
    expect(screen.getAllByRole('link', { name: 'Edit' })[0]).toHaveAttribute('href', '/my-use-cases/1/edit')
  })

  it('shows the empty state with a create button when there are no use cases', () => {
    renderList([])
    expect(screen.getByRole('heading', { name: 'No use cases yet' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Add your first use case' })).toHaveAttribute('href', '/my-use-cases/new')
  })
})
