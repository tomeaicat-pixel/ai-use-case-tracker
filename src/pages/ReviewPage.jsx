import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { STATUSES } from '../lib/constants'
import {
  friendlyDataError,
  listAllUseCases,
  listDepartments,
  readReviewFilters,
  reviewUseCase,
} from '../lib/useCases'
import ReviewCard from '../components/ReviewCard'
import LoadingScreen from '../components/LoadingScreen'
import Notice from '../components/Notice'
import { inputClass } from '../components/FormField'

export default function ReviewPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [departments, setDepartments] = useState(null)
  const [useCases, setUseCases] = useState(null)
  const [error, setError] = useState('')

  const { status, departmentId } = readReviewFilters(searchParams, departments ?? [])

  const loadDepartments = useCallback(async () => {
    setError('')
    try {
      setDepartments(await listDepartments(supabase))
    } catch (loadError) {
      setError(friendlyDataError(loadError))
    }
  }, [])

  // The list waits for the departments, so a department filter in the address can be checked first.
  const loadUseCases = useCallback(async () => {
    if (!departments) return
    setError('')
    setUseCases(null)
    try {
      setUseCases(await listAllUseCases(supabase, { status, departmentId }))
    } catch (loadError) {
      setError(friendlyDataError(loadError))
    }
  }, [departments, status, departmentId])

  useEffect(() => {
    loadDepartments()
  }, [loadDepartments])

  useEffect(() => {
    loadUseCases()
  }, [loadUseCases])

  const load = departments ? loadUseCases : loadDepartments

  function setFilter(name, value) {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(name, value)
    else next.delete(name)
    setSearchParams(next, { replace: true })
  }

  async function handleSave(id, values) {
    try {
      const updated = await reviewUseCase(supabase, id, values)
      // Keep the item in place (even if it no longer matches the filter) so the manager sees the result.
      setUseCases((current) => current.map((useCase) => (useCase.id === id ? updated : useCase)))
      return ''
    } catch (saveError) {
      return friendlyDataError(saveError)
    }
  }

  const filtered = Boolean(status || departmentId)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Review use cases</h1>
        <p className="mt-1 text-slate-600">Every employee's use cases, newest first. Set a status and leave a comment.</p>
      </div>

      <div className="flex flex-wrap items-end gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="w-48">
          <label htmlFor="filter-status" className="block text-sm font-medium text-slate-700">
            Status
          </label>
          <select
            id="filter-status"
            value={status}
            onChange={(event) => setFilter('status', event.target.value)}
            className={`${inputClass} border-slate-300`}
          >
            <option value="">All statuses</option>
            {STATUSES.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </div>
        <div className="w-56">
          <label htmlFor="filter-department" className="block text-sm font-medium text-slate-700">
            Department
          </label>
          <select
            id="filter-department"
            value={departmentId}
            onChange={(event) => setFilter('department', event.target.value)}
            className={`${inputClass} border-slate-300`}
          >
            <option value="">All departments</option>
            {(departments ?? []).map((department) => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </select>
        </div>
        {filtered && (
          <button
            type="button"
            onClick={() => setSearchParams({}, { replace: true })}
            className="rounded-md px-3 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-50"
          >
            Clear filters
          </button>
        )}
        {useCases && (
          <p className="ml-auto text-sm text-slate-600" aria-live="polite">
            Showing {useCases.length} use {useCases.length === 1 ? 'case' : 'cases'}
          </p>
        )}
      </div>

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

      {useCases === null && !error ? (
        <LoadingScreen />
      ) : useCases?.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <h2 className="text-lg font-semibold text-slate-900">No use cases found</h2>
          <p className="mt-2 text-slate-600">
            {filtered ? 'No use case matches these filters.' : 'Nobody has logged a use case yet.'}
          </p>
          {filtered && (
            <button
              type="button"
              onClick={() => setSearchParams({}, { replace: true })}
              className="mt-4 rounded-md bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        useCases && (
          <ul className="space-y-4" aria-label="All use cases">
            {useCases.map((useCase) => (
              <ReviewCard key={useCase.id} useCase={useCase} onSave={handleSave} />
            ))}
          </ul>
        )
      )}
    </div>
  )
}
