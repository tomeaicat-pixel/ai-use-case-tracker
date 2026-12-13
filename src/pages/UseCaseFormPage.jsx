import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import {
  createUseCase,
  friendlyDataError,
  getUseCase,
  listDepartments,
  toFormValues,
  updateUseCase,
} from '../lib/useCases'
import UseCaseForm from '../components/UseCaseForm'
import StatusBadge from '../components/StatusBadge'
import LoadingScreen from '../components/LoadingScreen'
import Notice from '../components/Notice'

/** Handles both /my-use-cases/new and /my-use-cases/:id/edit. */
export default function UseCaseFormPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const [departments, setDepartments] = useState(null)
  const [useCase, setUseCase] = useState(isEdit ? undefined : null) // undefined = loading
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const [departmentList, row] = await Promise.all([
          listDepartments(supabase),
          isEdit ? getUseCase(supabase, id) : Promise.resolve(null),
        ])
        if (!active) return
        setDepartments(departmentList)
        // Only the author edits content here; anything else is "not found".
        setUseCase(isEdit && row && row.user_id !== user.id ? null : row)
      } catch (error) {
        if (active) setLoadError(friendlyDataError(error))
      }
    }
    load()
    return () => {
      active = false
    }
  }, [id, isEdit, user.id])

  const initialValues = useMemo(
    () => (isEdit ? toFormValues(useCase) : { ...toFormValues(null), departmentId: profile?.department_id ?? '' }),
    [isEdit, useCase, profile?.department_id],
  )

  async function handleSubmit(values) {
    try {
      if (isEdit) await updateUseCase(supabase, id, values)
      else await createUseCase(supabase, values)
    } catch (error) {
      throw new Error(friendlyDataError(error))
    }
    navigate('/my-use-cases', { state: { message: isEdit ? 'Use case updated.' : 'Use case added with status Idea.' } })
  }

  const back = (
    <Link to="/my-use-cases" className="text-sm font-medium text-indigo-700 hover:underline">
      ← Back to My use cases
    </Link>
  )

  if (loadError) {
    return (
      <div className="space-y-4">
        {back}
        <Notice type="error">{loadError}</Notice>
      </div>
    )
  }
  if (!departments || useCase === undefined) return <LoadingScreen />
  if (isEdit && !useCase) {
    return (
      <div className="space-y-4">
        {back}
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <h1 className="text-xl font-semibold">Use case not found</h1>
          <p className="mt-2 text-slate-600">It may have been deleted, or it belongs to someone else.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {back}
      <div>
        <h1 className="text-2xl font-semibold">{isEdit ? 'Edit use case' : 'New use case'}</h1>
        {!isEdit && <p className="mt-1 text-slate-600">New use cases start with status Idea. Your manager reviews them.</p>}
      </div>

      {isEdit && (
        <section aria-label="Review" className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
          <div className="flex items-center gap-2">
            <span className="font-medium text-slate-700">Status:</span>
            <StatusBadge status={useCase.status} />
            <span className="text-slate-500">(set by your manager)</span>
          </div>
          <p className="mt-2">
            <span className="font-medium text-slate-700">Manager comment: </span>
            <span className="text-slate-700">{useCase.manager_comment || 'No comment yet.'}</span>
          </p>
        </section>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <UseCaseForm
          initialValues={initialValues}
          departments={departments}
          submitLabel={isEdit ? 'Save changes' : 'Add use case'}
          onSubmit={handleSubmit}
          onCancel={() => navigate('/my-use-cases')}
        />
      </div>
    </div>
  )
}
