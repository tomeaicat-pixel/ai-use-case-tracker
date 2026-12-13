import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { STATUSES } from '../lib/constants'
import { computeDashboardStats, listDashboardUseCases } from '../lib/dashboard'
import { formatHours, friendlyDataError, listDepartments } from '../lib/useCases'
import StatCard from '../components/StatCard'
import LoadingScreen from '../components/LoadingScreen'
import Notice from '../components/Notice'

// Presentational part, tested with sample data.
export function DashboardView({ stats }) {
  return (
    <div className="space-y-8">
      {stats.totalUseCases === 0 && (
        <p className="rounded-md border border-dashed border-slate-300 bg-white px-4 py-3 text-sm text-slate-600">
          No use cases yet. The numbers fill in as soon as employees log their use cases.
        </p>
      )}

      <section aria-label="Totals" className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Hours saved per week"
          value={formatHours(stats.totalHoursInUse)}
          hint={`From ${stats.inUseCount} use ${stats.inUseCount === 1 ? 'case' : 'cases'} with status In use`}
        />
        <StatCard
          label="Average hours per In use use case"
          value={formatHours(stats.averageHoursInUse)}
          hint="Total In use hours ÷ In use use cases"
        />
        <StatCard label="Use cases" value={stats.totalUseCases} hint="All statuses" />
      </section>

      <section aria-labelledby="by-status">
        <h2 id="by-status" className="mb-3 text-lg font-semibold">Use cases per status</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STATUSES.map((status) => (
            <StatCard key={status} label={status} value={stats.byStatus[status]} tone={status} />
          ))}
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-2">
        <section aria-labelledby="by-department">
          <h2 id="by-department" className="mb-3 text-lg font-semibold">Hours saved per week by department</h2>
          <table className="w-full overflow-hidden rounded-xl bg-white text-sm shadow-sm ring-1 ring-slate-200">
            <thead className="bg-slate-50 text-left text-slate-600">
              <tr>
                <th scope="col" className="px-4 py-2 font-medium">Department</th>
                <th scope="col" className="px-4 py-2 text-right font-medium">In use</th>
                <th scope="col" className="px-4 py-2 text-right font-medium">Hours / week</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stats.hoursByDepartment.map((row) => (
                <tr key={row.id ?? row.name}>
                  <th scope="row" className="px-4 py-2 text-left font-medium text-slate-800">{row.name}</th>
                  <td className="px-4 py-2 text-right tabular-nums">{row.inUse}</td>
                  <td className="px-4 py-2 text-right tabular-nums">{formatHours(row.hours)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t border-slate-200 bg-slate-50 font-semibold">
              <tr>
                <th scope="row" className="px-4 py-2 text-left">Total</th>
                <td className="px-4 py-2 text-right tabular-nums">{stats.inUseCount}</td>
                <td className="px-4 py-2 text-right tabular-nums">{formatHours(stats.totalHoursInUse)}</td>
              </tr>
            </tfoot>
          </table>
          <p className="mt-2 text-xs text-slate-500">Only use cases with status In use count towards hours.</p>
        </section>

        <section aria-labelledby="by-tool">
          <h2 id="by-tool" className="mb-3 text-lg font-semibold">Most used AI tools</h2>
          <table className="w-full overflow-hidden rounded-xl bg-white text-sm shadow-sm ring-1 ring-slate-200">
            <thead className="bg-slate-50 text-left text-slate-600">
              <tr>
                <th scope="col" className="px-4 py-2 font-medium">AI tool</th>
                <th scope="col" className="px-4 py-2 text-right font-medium">Use cases</th>
                <th scope="col" className="px-4 py-2 text-right font-medium">Hours / week (In use)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stats.tools.map((row) => (
                <tr key={row.tool}>
                  <th scope="row" className="px-4 py-2 text-left font-medium text-slate-800">{row.tool}</th>
                  <td className="px-4 py-2 text-right tabular-nums">{row.count}</td>
                  <td className="px-4 py-2 text-right tabular-nums">{formatHours(row.hours)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-slate-500">Use cases of every status, most used first.</p>
        </section>
      </div>
    </div>
  )
}

export default function DashboardPage() {
  const [stats, setStats] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setError('')
    setLoading(true)
    try {
      const [useCases, departments] = await Promise.all([listDashboardUseCases(supabase), listDepartments(supabase)])
      setStats(computeDashboardStats(useCases, departments))
    } catch (loadError) {
      setError(friendlyDataError(loadError))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Dashboard</h1>
          <p className="mt-1 text-slate-600">How much time AI saves across the company, every week.</p>
        </div>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60"
        >
          {loading && stats ? 'Refreshing…' : 'Refresh'}
        </button>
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

      {stats ? <DashboardView stats={stats} /> : !error && <LoadingScreen />}
    </div>
  )
}
