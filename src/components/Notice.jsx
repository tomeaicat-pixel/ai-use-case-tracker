const styles = {
  success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  error: 'border-red-200 bg-red-50 text-red-700',
}

export default function Notice({ type = 'success', children, action }) {
  return (
    <div
      role={type === 'error' ? 'alert' : 'status'}
      className={`flex flex-wrap items-center justify-between gap-3 rounded-md border px-4 py-3 text-sm ${styles[type]}`}
    >
      <span>{children}</span>
      {action}
    </div>
  )
}
