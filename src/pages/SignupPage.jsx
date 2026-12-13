import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { buildSignupPayload, friendlyAuthError, MIN_PASSWORD_LENGTH, validateSignup } from '../lib/auth'
import PasswordInput from '../components/PasswordInput'

const inputClass =
  'mt-1 block w-full rounded-md border bg-white px-3 py-2 text-slate-900 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200'

function Field({ id, label, error, children }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-slate-700">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  )
}

export default function SignupPage() {
  const navigate = useNavigate()
  const [values, setValues] = useState({ fullName: '', email: '', password: '', departmentId: '' })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [departments, setDepartments] = useState([])
  const [departmentsError, setDepartmentsError] = useState('')

  const loadDepartments = useCallback(async () => {
    setDepartmentsError('')
    const { data, error } = await supabase.from('departments').select('id, name').order('name')
    if (error) setDepartmentsError('Could not load departments.')
    else setDepartments(data)
  }, [])

  useEffect(() => {
    loadDepartments()
  }, [loadDepartments])

  function update(field) {
    return (event) => setValues((current) => ({ ...current, [field]: event.target.value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return
    setFormError('')
    const validation = validateSignup(values)
    setErrors(validation)
    if (Object.keys(validation).length > 0) return

    setSubmitting(true)
    const { data, error } = await supabase.auth.signUp(buildSignupPayload(values))
    setSubmitting(false)
    if (error) {
      setFormError(friendlyAuthError(error))
      return
    }
    if (!data.session) {
      // Only happens if email confirmation is switched on in Supabase.
      setFormError('Account created. Check your email to confirm it, then log in.')
      return
    }
    navigate('/my-use-cases', { replace: true })
  }

  const borderFor = (field) => (errors[field] ? 'border-red-400' : 'border-slate-300')

  return (
    <div className="mx-auto max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h1 className="text-2xl font-semibold">Create your account</h1>
      <p className="mt-1 text-sm text-slate-600">New accounts are employee accounts.</p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <Field id="fullName" label="Full name" error={errors.fullName}>
          <input
            id="fullName"
            autoComplete="name"
            value={values.fullName}
            onChange={update('fullName')}
            aria-invalid={Boolean(errors.fullName)}
            className={`${inputClass} ${borderFor('fullName')}`}
          />
        </Field>
        <Field id="email" label="Email" error={errors.email}>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={update('email')}
            aria-invalid={Boolean(errors.email)}
            className={`${inputClass} ${borderFor('email')}`}
          />
        </Field>
        <Field id="password" label={`Password (at least ${MIN_PASSWORD_LENGTH} characters)`} error={errors.password}>
          <PasswordInput
            id="password"
            autoComplete="new-password"
            value={values.password}
            onChange={update('password')}
            aria-invalid={Boolean(errors.password)}
            className={`${inputClass} ${borderFor('password')}`}
          />
        </Field>
        <Field id="departmentId" label="Department" error={errors.departmentId}>
          <select
            id="departmentId"
            value={values.departmentId}
            onChange={update('departmentId')}
            aria-invalid={Boolean(errors.departmentId)}
            className={`${inputClass} ${borderFor('departmentId')}`}
          >
            <option value="">Choose a department</option>
            {departments.map((department) => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </select>
          {departmentsError && (
            <p className="mt-1 text-sm text-red-700">
              {departmentsError}{' '}
              <button type="button" onClick={loadDepartments} className="font-medium underline">
                Try again
              </button>
            </p>
          )}
        </Field>

        {formError && (
          <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {formError}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-md bg-indigo-600 px-4 py-2.5 font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'Creating account…' : 'Sign up'}
        </button>
        <p className="text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-indigo-700 hover:underline">
            Log in
          </Link>
        </p>
      </form>
    </div>
  )
}
