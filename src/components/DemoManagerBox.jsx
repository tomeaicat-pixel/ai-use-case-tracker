import { DEMO_MANAGER } from '../lib/config'

export default function DemoManagerBox({ onUse }) {
  return (
    <aside aria-label="Demo manager account" className="rounded-lg border border-indigo-200 bg-indigo-50 p-4 text-sm">
      <p className="font-semibold text-indigo-900">Demo manager account</p>
      <p className="mt-1 text-indigo-800">Use it to test the manager role. Create your own employee account with Sign up.</p>
      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
        <dt className="text-indigo-700">Email</dt>
        <dd className="font-mono text-indigo-950 break-all">{DEMO_MANAGER.email}</dd>
        <dt className="text-indigo-700">Password</dt>
        <dd className="font-mono text-indigo-950">{DEMO_MANAGER.password}</dd>
      </dl>
      {onUse && (
        <button
          type="button"
          onClick={onUse}
          className="mt-3 text-sm font-medium text-indigo-700 underline-offset-2 hover:underline"
        >
          Fill in the demo manager
        </button>
      )}
    </aside>
  )
}
