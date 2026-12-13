export default function ConfigErrorPage() {
  return (
    <div className="mx-auto mt-24 max-w-lg rounded-xl border border-red-200 bg-white p-6 text-slate-800 shadow-sm">
      <h1 className="text-xl font-semibold text-red-700">The app is not configured</h1>
      <p className="mt-2">
        The environment variables <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> are missing.
        Add them to <code>.env</code> for local development, or to the Netlify site settings, then rebuild.
      </p>
    </div>
  )
}
