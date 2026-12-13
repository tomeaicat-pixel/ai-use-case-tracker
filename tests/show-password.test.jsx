// Tests for _specs/show-password.md (no network)
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import PasswordInput from '../src/components/PasswordInput'
import LoginForm from '../src/components/LoginForm'
import SignupPage from '../src/pages/SignupPage'

vi.mock('../src/lib/supabase', () => ({
  supabase: {
    auth: { signInWithPassword: vi.fn().mockResolvedValue({ error: null }) },
    from: () => ({ select: () => ({ order: () => Promise.resolve({ data: [{ id: 'd1', name: 'Sales' }], error: null }) }) }),
  },
  isSupabaseConfigured: true,
}))

describe('password eye button', () => {
  it('starts hidden, shows the password, and hides it again', async () => {
    const user = userEvent.setup()
    render(
      <>
        <label htmlFor="pw">Password</label>
        <PasswordInput id="pw" defaultValue="" />
      </>,
    )
    const field = screen.getByLabelText('Password')
    await user.type(field, 'Secret-123')
    expect(field).toHaveAttribute('type', 'password')

    await user.click(screen.getByRole('button', { name: 'Show password' }))
    expect(field).toHaveAttribute('type', 'text')
    expect(field).toHaveValue('Secret-123')
    expect(screen.getByRole('button', { name: 'Hide password' })).toHaveAttribute('aria-pressed', 'true')

    await user.click(screen.getByRole('button', { name: 'Hide password' }))
    expect(field).toHaveAttribute('type', 'password')
  })

  it('does not submit the log-in form', async () => {
    const user = userEvent.setup()
    const { supabase } = await import('../src/lib/supabase')
    render(
      <MemoryRouter>
        <LoginForm />
      </MemoryRouter>,
    )
    await user.type(screen.getByLabelText('Email'), 'ana@example.com')
    await user.type(screen.getByLabelText('Password'), 'Secret-123')
    await user.click(screen.getByRole('button', { name: 'Show password' }))
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'text')
    expect(supabase.auth.signInWithPassword).not.toHaveBeenCalled()
  })

  it('is on the sign-up form too', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <SignupPage />
      </MemoryRouter>,
    )
    const field = screen.getByLabelText(/^Password \(at least/)
    expect(field).toHaveAttribute('type', 'password')
    await user.click(screen.getByRole('button', { name: 'Show password' }))
    expect(field).toHaveAttribute('type', 'text')
  })
})
