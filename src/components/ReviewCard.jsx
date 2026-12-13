import { useState } from 'react'
import StatusBadge from './StatusBadge'
import { inputClass } from './FormField'
import { STATUSES } from '../lib/constants'
import { formatHours } from '../lib/useCases'

// One use case on the Review page: details plus a status + comment form.
// onSave(id, { status, comment }) returns an error message, or '' on success.
export default function ReviewCard({ useCase, onSave }) {
  const [status, setStatus] = useState(useCase.status)
  const [comment, setComment] = useState(useCase.manager_comment ?? '')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  const changed = status !== useCase.status || comment.trim() !== (useCase.manager_comment ?? '')
  const statusId = `status-${useCase.id}`
  const commentId = `comment-${useCase.id}`

  async function handleSubmit(event) {
    event.preventDefault()
    if (!changed || saving) return
    setSaving(true)
    setSaved(false)
    setError('')
    const message = await onSave(useCase.id, { status, comment })
    setSaving(false)
    if (message) setError(message)
    else {
      setComment((current) => current.trim())
      setSaved(true)
    }
  }

  return (
    <li className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-semibold text-slate-900" title={useCase.title}>
            {useCase.title}
          </h2>
          <dl className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
            <div className="flex gap-1">
              <dt className="text-slate-500">By:</dt>
              <dd className="font-medium text-slate-800">{useCase.profiles?.full_name || 'Unknown author'}</dd>
            </div>
            <div className="flex gap-1">
              <dt className="text-slate-500">Department:</dt>
              <dd className="font-medium text-slate-800">{useCase.departments?.name ?? '—'}</dd>
            </div>
            <div className="flex gap-1">
              <dt className="text-slate-500">AI tool:</dt>
              <dd className="font-medium text-slate-800">{useCase.ai_tool}</dd>
            </div>
            <div className="flex gap-1">
              <dt className="text-slate-500">Hours saved per week:</dt>
              <dd className="font-medium text-slate-800">{formatHours(useCase.hours_saved_per_week)}</dd>
            </div>
          </dl>
        </div>
        <div className="flex items-center gap-2">
          <span className="sr-only">Current status:</span>
          <StatusBadge status={useCase.status} />
        </div>
      </div>

      <p className="mt-3 whitespace-pre-line text-sm text-slate-600">{useCase.problem}</p>

      <form onSubmit={handleSubmit} className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-[12rem_1fr_auto] sm:items-end">
        <div>
          <label htmlFor={statusId} className="block text-sm font-medium text-slate-700">
            Status
          </label>
          <select
            id={statusId}
            value={status}
            onChange={(event) => {
              setStatus(event.target.value)
              setSaved(false)
            }}
            className={`${inputClass} border-slate-300`}
          >
            {STATUSES.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={commentId} className="block text-sm font-medium text-slate-700">
            Manager comment
          </label>
          <textarea
            id={commentId}
            rows={2}
            value={comment}
            onChange={(event) => {
              setComment(event.target.value)
              setSaved(false)
            }}
            placeholder="Optional feedback for the employee"
            className={`${inputClass} border-slate-300`}
          />
        </div>
        <button
          type="submit"
          disabled={!changed || saving}
          className="rounded-md bg-indigo-600 px-4 py-2.5 font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Save'}
        </button>
      </form>

      {saved && (
        <p role="status" className="mt-2 text-sm text-emerald-700">
          Saved.
        </p>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {error}
        </p>
      )}
    </li>
  )
}
