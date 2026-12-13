// Tests for _specs/manager-review.md (no network)
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ReviewCard from '../src/components/ReviewCard'
import { readReviewFilters } from '../src/lib/useCases'

const departments = [
  { id: 'd-sales', name: 'Sales' },
  { id: 'd-hr', name: 'HR' },
]

describe('review filters from the address', () => {
  it('keeps valid status and department', () => {
    const params = new URLSearchParams('status=In use&department=d-hr')
    expect(readReviewFilters(params, departments)).toEqual({ status: 'In use', departmentId: 'd-hr' })
  })

  it('ignores unknown values', () => {
    const params = new URLSearchParams('status=Done&department=nope')
    expect(readReviewFilters(params, departments)).toEqual({ status: '', departmentId: '' })
    expect(readReviewFilters(new URLSearchParams(''), departments)).toEqual({ status: '', departmentId: '' })
  })
})

const row = {
  id: 'u1',
  title: 'Contract summaries',
  problem: 'Long contracts take hours to read',
  ai_tool: 'Claude',
  hours_saved_per_week: 3,
  status: 'Idea',
  manager_comment: null,
  departments: { name: 'Sales' },
  profiles: { full_name: 'Ana Example' },
}

describe('review card', () => {
  it('shows author, department, tool, hours and status', () => {
    render(<ReviewCard useCase={row} onSave={vi.fn()} />)
    expect(screen.getByText('Ana Example')).toBeInTheDocument()
    expect(screen.getByText('Sales')).toBeInTheDocument()
    expect(screen.getByText('Claude')).toBeInTheDocument()
    expect(screen.getByText('3')).toBeInTheDocument()
    expect(screen.getByLabelText('Status')).toHaveValue('Idea')
  })

  it('shows "Unknown author" when the profile has no name', () => {
    render(<ReviewCard useCase={{ ...row, profiles: null }} onSave={vi.fn()} />)
    expect(screen.getByText('Unknown author')).toBeInTheDocument()
  })

  it('enables Save only after a change and sends only status and comment', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn().mockResolvedValue('')
    render(<ReviewCard useCase={row} onSave={onSave} />)

    const save = screen.getByRole('button', { name: 'Save' })
    expect(save).toBeDisabled()

    await user.selectOptions(screen.getByLabelText('Status'), 'Testing')
    await user.type(screen.getByLabelText('Manager comment'), 'Try it for two weeks')
    expect(save).toBeEnabled()

    await user.click(save)
    expect(onSave).toHaveBeenCalledWith('u1', { status: 'Testing', comment: 'Try it for two weeks' })
    expect(await screen.findByText('Saved.')).toBeInTheDocument()
  })

  it('shows a save error and keeps the typed values', async () => {
    const user = userEvent.setup()
    render(<ReviewCard useCase={row} onSave={vi.fn().mockResolvedValue('Could not save.')} />)
    await user.type(screen.getByLabelText('Manager comment'), 'Hello')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not save.')
    expect(screen.getByLabelText('Manager comment')).toHaveValue('Hello')
  })
})
