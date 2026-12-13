import { STATUS_STYLES } from '../lib/constants'

// One dashboard number. `tone` is a status name (coloured like its badge) or empty.
export default function StatCard({ label, value, hint, tone }) {
  const toneClass = tone ? STATUS_STYLES[tone] : 'bg-white text-slate-900 ring-slate-200'
  return (
    <div className={`rounded-xl p-5 shadow-sm ring-1 ring-inset ${toneClass}`}>
      <p className="text-sm font-medium opacity-80">{label}</p>
      <p className="mt-1 text-3xl font-semibold tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs opacity-75">{hint}</p>}
    </div>
  )
}
