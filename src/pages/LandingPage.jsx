import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import LoginForm from '../components/LoginForm'

const points = [
  { title: 'Log it', text: 'Employees record each way they use AI: the problem, the tool and the hours it saves.' },
  { title: 'Review it', text: 'A manager moves each idea from Idea to Testing to In use, and leaves feedback.' },
  { title: 'Measure it', text: 'See the hours saved every week, by department and by AI tool.' },
]

export default function LandingPage() {
  const { user, profile, loading } = useAuth()

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[1.2fr_1fr]">
      <section>
        <p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">AI Use-Case Tracker</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          See how much time AI saves your company every week
        </h1>
        <p className="mt-4 max-w-xl text-lg text-slate-600">
          One place where your team shares how it uses ChatGPT, Claude, Copilot and Gemini at work, and where
          managers turn the best ideas into everyday practice.
        </p>
        <ul className="mt-8 space-y-4">
          {points.map((point) => (
            <li key={point.title} className="flex gap-3">
              <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-indigo-500" />
              <div>
                <p className="font-semibold text-slate-900">{point.title}</p>
                <p className="text-slate-600">{point.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        {user && !loading ? (
          <div className="space-y-4 text-center">
            <h2 className="text-xl font-semibold">Welcome back, {profile?.full_name}</h2>
            <Link
              to="/my-use-cases"
              className="inline-block rounded-md bg-indigo-600 px-4 py-2.5 font-semibold text-white hover:bg-indigo-700"
            >
              Go to My use cases
            </Link>
          </div>
        ) : (
          <>
            <h2 className="mb-4 text-xl font-semibold">Log in</h2>
            <LoginForm />
          </>
        )}
      </section>
    </div>
  )
}
