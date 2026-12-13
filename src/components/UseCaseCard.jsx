import { useState } from 'react'
import { Link } from 'react-router-dom'
import StatusBadge from './StatusBadge'
import { formatHours } from '../lib/useCases'

export default function UseCaseCard({ useCase, onDelete }) {
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)

  async function handleDelete() {
    setDeleting(true)
    const ok = await onDelete(useCase.id)
    if (!ok) {
      setDeleting(false)
      setConfirming(false)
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
              <dt className="text-slate-500">AI tool:</dt>
              <dd className="font-medium text-slate-800">{useCase.ai_tool}</dd>
            </div>
            <div className="flex gap-1">
              <dt className="text-slate-500">Hours saved per week:</dt>
              <dd className="font-medium text-slate-800">{formatHours(useCase.hours_saved_per_week)}</dd>
            </div>
            <div className="flex gap-1">
              <dt className="text-slate-500">Department:</dt>
              <dd className="font-medium text-slate-800">{useCase.departments?.name ?? '—'}</dd>
            </div>
          </dl>
        </div>
        <div className="flex items-center gap-2">
          <span className="sr-only">Status:</span>
          <StatusBadge status={useCase.status} />
        </div>
      </div>

      <p className="mt-3 line-clamp-2 text-sm text-slate-600">{useCase.problem}</p>

      {useCase.manager_comment && (
        <div className="mt-3 rounded-md border-l-4 border-indigo-300 bg-indigo-50 px-3 py-2 text-sm">
          <p className="font-medium text-indigo-900">Manager comment</p>
          <p className="text-indigo-900/90">{useCase.manager_comment}</p>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
        <Link
          to={`/my-use-cases/${useCase.id}/edit`}
          className="rounded-md border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-100"
        >
          Edit
        </Link>
        {!confirming ? (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="rounded-md px-3 py-1.5 font-medium text-rose-700 hover:bg-rose-50"
          >
            Delete
          </button>
        ) : (
          <span className="flex flex-wrap items-center gap-2 rounded-md bg-rose-50 px-3 py-1.5">
            <span className="text-rose-800">Delete this use case? This cannot be undone.</span>
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="rounded bg-rose-600 px-2.5 py-1 font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
            >
              {deleting ? 'Deleting…' : 'Yes, delete'}
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              disabled={deleting}
              className="rounded px-2.5 py-1 font-medium text-slate-700 hover:bg-white"
            >
              Cancel
            </button>
          </span>
        )}
      </div>
    </li>
  )
}
