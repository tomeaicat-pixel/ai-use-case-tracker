// Tests for _specs/landing-and-auth.md
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { AuthContext } from '../src/context/AuthContext'
import ProtectedRoute from '../src/components/ProtectedRoute'
import Header from '../src/components/Header'
import Footer from '../src/components/Footer'
import { buildSignupPayload, getRouteAccess, validateSignup } from '../src/lib/auth'
import { GITHUB_URL } from '../src/lib/config'

const employee = { id: 'u1', full_name: 'Ana Employee', role: 'employee' }
const manager = { id: 'u2', full_name: 'Marko Manager', role: 'manager' }

function authValue(overrides = {}) {
  const profile = overrides.profile ?? null
  return {
    session: profile ? { user: { id: profile.id } } : null,
    user: profile ? { id: profile.id } : null,
    profile,
    isManager: profile?.role === 'manager',
    loading: false,
    signOut: vi.fn(),
    reloadProfile: vi.fn(),
    ...overrides,
  }
}

function LoginProbe() {
  const location = useLocation()
  return <p>Login page, came from {location.state?.from}</p>
}

function renderGuard({ auth, path, requiredRole }) {
  return render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/login" element={<LoginProbe />} />
          <Route
            path={path}
            element={
              <ProtectedRoute requiredRole={requiredRole}>
                <p>Secret page</p>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

describe('route guard', () => {
  it('sends a logged-out visitor to the log-in page and remembers the requested page', () => {
    renderGuard({ auth: authValue(), path: '/my-use-cases' })
    expect(screen.getByText('Login page, came from /my-use-cases')).toBeInTheDocument()
    expect(screen.queryByText('Secret page')).not.toBeInTheDocument()
  })

  it('shows "managers only" to an employee on a manager page', () => {
    renderGuard({ auth: authValue({ profile: employee }), path: '/review', requiredRole: 'manager' })
    expect(screen.getByRole('heading', { name: 'Managers only' })).toBeInTheDocument()
    expect(screen.queryByText('Secret page')).not.toBeInTheDocument()
  })

  it('lets a manager through to a manager page', () => {
    renderGuard({ auth: authValue({ profile: manager }), path: '/review', requiredRole: 'manager' })
    expect(screen.getByText('Secret page')).toBeInTheDocument()
  })

  it('shows a loading state instead of redirecting while the session loads', () => {
    renderGuard({ auth: authValue({ loading: true }), path: '/my-use-cases' })
    expect(screen.getByRole('status')).toBeInTheDocument()
    expect(screen.queryByText(/Login page/)).not.toBeInTheDocument()
  })

  it('decides access correctly', () => {
    expect(getRouteAccess({ loading: true })).toBe('loading')
    expect(getRouteAccess({ loading: false, session: null })).toBe('login')
    expect(getRouteAccess({ loading: false, session: {}, profile: employee, requiredRole: 'manager' })).toBe('forbidden')
    expect(getRouteAccess({ loading: false, session: {}, profile: employee })).toBe('allow')
  })
})

describe('sign-up form rules', () => {
  const valid = { fullName: 'Ana', email: 'ana@example.com', password: 'secret1', departmentId: 'd1' }

  it('accepts a complete form', () => {
    expect(validateSignup(valid)).toEqual({})
  })

  it('requires every field', () => {
    const errors = validateSignup({ fullName: ' ', email: '', password: '', departmentId: '' })
    expect(Object.keys(errors).sort()).toEqual(['departmentId', 'email', 'fullName', 'password'])
  })

  it('rejects a short password and a malformed email', () => {
    const errors = validateSignup({ ...valid, email: 'not-an-email', password: '12345' })
    expect(errors.email).toBeTruthy()
    expect(errors.password).toBeTruthy()
  })

  it('never sends a role with the sign-up', () => {
    const payload = buildSignupPayload({ ...valid, role: 'manager' })
    expect(payload.options.data).toEqual({ full_name: 'Ana', department_id: 'd1' })
    expect(JSON.stringify(payload)).not.toContain('role')
  })
})

describe('layout', () => {
  function renderHeader(profile) {
    return render(
      <AuthContext.Provider value={authValue({ profile })}>
        <MemoryRouter>
          <Header />
        </MemoryRouter>
      </AuthContext.Provider>,
    )
  }

  it('shows Review and Dashboard links only to a manager', () => {
    renderHeader(manager)
    expect(screen.getByRole('link', { name: 'Review' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Dashboard' })).toBeInTheDocument()
  })

  it('hides Review and Dashboard links from an employee', () => {
    renderHeader(employee)
    expect(screen.getByRole('link', { name: 'My use cases' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Review' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Dashboard' })).not.toBeInTheDocument()
  })

  it('links the footer to the GitHub repository', () => {
    render(<Footer />)
    expect(screen.getByRole('link', { name: /github/i })).toHaveAttribute('href', GITHUB_URL)
  })
})
