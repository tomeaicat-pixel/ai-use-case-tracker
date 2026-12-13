import LoginForm from '../components/LoginForm'

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h1 className="mb-4 text-2xl font-semibold">Log in</h1>
      <LoginForm />
    </div>
  )
}
