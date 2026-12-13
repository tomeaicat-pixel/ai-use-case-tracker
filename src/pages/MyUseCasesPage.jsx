import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { deleteUseCase, friendlyDataError, listMyUseCases } from '../lib/useCases'
import UseCaseList from '../components/UseCaseList'
import LoadingScreen from '../components/LoadingScreen'
import Notice from '../components/Notice'

export default function MyUseCasesPage() {
  const { user } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [useCases, setUseCases] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState(location.state?.message ?? '')

  // Show a message passed from the create/edit page once, then clear it from history.
  useEffect(() => {
    if (location.state?.message) navigate(location.pathname, { replace: true, state: null })
  }, [location.state, location.pathname, navigate])

  const load = useCallback(async () => {
    setError('')
    try {
      setUseCases(await listMyUseCases(supabase, user.id))
    } catch (loadError) {
      setError(friendlyDataError(loadError))
    }
  }, [user.id])

  useEffect(() => {
    load()
  }, [load])

  async function handleDelete(id) {
    setMessage('')
    try {
      await deleteUseCase(supabase, id)
      setUseCases((current) => current.filter((useCase) => useCase.id !== id))
      setMessage('Use case deleted.')
      return true
    } catch (deleteError) {
      setError(friendlyDataError(deleteError))
      return false
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">My use cases</h1>
          <p className="mt-1 text-slate-600">The ways you use AI at work, newest first. Your manager sets the status.</p>
        </div>
        <Link
          to="/my-use-cases/new"
          className="rounded-md bg-indigo-600 px-4 py-2.5 font-semibold text-white shadow-sm hover:bg-indigo-700"
        >
          + New use case
        </Link>
      </div>

      {message && <Notice>{message}</Notice>}
      {error && (
        <Notice
          type="error"
          action={
            <button type="button" onClick={load} className="font-medium underline">
              Try again
            </button>
          }
        >
          {error}
        </Notice>
      )}

      {useCases === null && !error ? <LoadingScreen /> : useCases && <UseCaseList useCases={useCases} onDelete={handleDelete} />}
    </div>
  )
}
