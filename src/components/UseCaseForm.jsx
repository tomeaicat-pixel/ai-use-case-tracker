import { useEffect, useState } from 'react'
import { AI_TOOLS } from '../lib/constants'
import { validateUseCase } from '../lib/useCases'
import FormField, { borderClass, inputClass } from './FormField'

/**
 * Create / edit form for the author's own fields only.
 * onSubmit(values) must return a promise; errors it throws are shown above the button.
 */
export default function UseCaseForm({ initialValues, departments, submitLabel, onSubmit, onCancel }) {
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => setValues(initialValues), [initialValues])

  function update(field) {
    return (event) => setValues((current) => ({ ...current, [field]: event.target.value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return
    setFormError('')
    const validation = validateUseCase(values)
    setErrors(validation)
    if (Object.keys(validation).length > 0) return
    setSubmitting(true)
    try {
      await onSubmit(values)
    } catch (error) {
      setFormError(error.message || 'Could not save. Please try again.')
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <FormField id="title" label="Title" error={errors.title}>
        <input
          id="title"
          value={values.title}
          onChange={update('title')}
          aria-invalid={Boolean(errors.title)}
          placeholder="For example: Drafting customer follow-up emails"
          className={`${inputClass} ${borderClass(errors.title)}`}
        />
      </FormField>

      <FormField id="problem" label="Problem it solves" error={errors.problem}>
        <textarea
          id="problem"
          rows={5}
          value={values.problem}
          onChange={update('problem')}
          aria-invalid={Boolean(errors.problem)}
          placeholder="What took time before, and how does AI help?"
          className={`${inputClass} ${borderClass(errors.problem)}`}
        />
      </FormField>

      <div className="grid gap-5 sm:grid-cols-3">
        <FormField id="aiTool" label="AI tool used" error={errors.aiTool}>
          <select
            id="aiTool"
            value={values.aiTool}
            onChange={update('aiTool')}
            aria-invalid={Boolean(errors.aiTool)}
            className={`${inputClass} ${borderClass(errors.aiTool)}`}
          >
            <option value="">Choose a tool</option>
            {AI_TOOLS.map((tool) => (
              <option key={tool} value={tool}>
                {tool}
              </option>
            ))}
          </select>
        </FormField>

        <FormField id="departmentId" label="Department" error={errors.departmentId}>
          <select
            id="departmentId"
            value={values.departmentId}
            onChange={update('departmentId')}
            aria-invalid={Boolean(errors.departmentId)}
            className={`${inputClass} ${borderClass(errors.departmentId)}`}
          >
            <option value="">Choose a department</option>
            {departments.map((department) => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </select>
        </FormField>

        <FormField id="hours" label="Hours saved per week" hint="0 or more, decimals allowed" error={errors.hours}>
          <input
            id="hours"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.5"
            value={values.hours}
            onChange={update('hours')}
            aria-invalid={Boolean(errors.hours)}
            className={`${inputClass} ${borderClass(errors.hours)}`}
          />
        </FormField>
      </div>

      {formError && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {formError}
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={submitting}
          className="rounded-md bg-indigo-600 px-5 py-2.5 font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'Saving…' : submitLabel}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-md border border-slate-300 px-5 py-2.5 font-medium text-slate-700 hover:bg-slate-100"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}
