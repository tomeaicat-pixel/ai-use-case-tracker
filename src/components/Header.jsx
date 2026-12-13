import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { APP_NAME } from '../lib/config'

const navClass = ({ isActive }) =>
  `rounded-md px-3 py-2 text-sm font-medium ${
    isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
  }`

export default function Header() {
  const { user, profile, isManager, signOut } = useAuth()
  const navigate = useNavigate()

  async function handleSignOut() {
    await signOut()
    navigate('/', { replace: true })
  }

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link to="/" className="flex items-center gap-2 font-semibold text-slate-900">
          <img src="/favicon.svg" alt="" className="h-7 w-7" />
          {APP_NAME}
        </Link>

        {user && (
          <div className="flex flex-wrap items-center gap-1 sm:gap-3">
            <nav aria-label="Main" className="flex items-center gap-1">
              <NavLink to="/my-use-cases" className={navClass}>
                My use cases
              </NavLink>
              {isManager && (
                <>
                  <NavLink to="/review" className={navClass}>
                    Review
                  </NavLink>
                  <NavLink to="/dashboard" className={navClass}>
                    Dashboard
                  </NavLink>
                </>
              )}
            </nav>
            <div className="hidden text-right text-xs leading-tight sm:block">
              <div className="font-medium text-slate-900">{profile?.full_name}</div>
              <div className="capitalize text-slate-500">{profile?.role}</div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Log out
            </button>
          </div>
        )}
      </div>
    </header>
  )
}
