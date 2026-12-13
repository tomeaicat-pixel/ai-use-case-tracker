import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getRouteAccess } from '../lib/auth'
import LoadingScreen from './LoadingScreen'

// Hides pages in the UI only. The data itself is protected by RLS in the database.
export default function ProtectedRoute({ requiredRole, children }) {
  const { loading, session, profile } = useAuth()
  const location = useLocation()
  const access = getRouteAccess({ loading, session, profile, requiredRole })

  if (access === 'loading') return <LoadingScreen />
  if (access === 'login') return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (access === 'forbidden') {
    return (
      <div className="mx-auto max-w-md rounded-xl border border-amber-200 bg-amber-50 p-6 text-center">
        <h1 className="text-lg font-semibold text-amber-900">Managers only</h1>
        <p className="mt-2 text-sm text-amber-800">This page is only available to managers.</p>
        <Link to="/my-use-cases" className="mt-4 inline-block text-sm font-medium text-indigo-700 hover:underline">
          Back to My use cases
        </Link>
      </div>
    )
  }
  return children
}
