import { Link } from 'react-router-dom'
import UseCaseCard from './UseCaseCard'

export default function UseCaseList({ useCases, onDelete }) {
  if (useCases.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <h2 className="text-lg font-semibold text-slate-900">No use cases yet</h2>
        <p className="mx-auto mt-2 max-w-md text-slate-600">
          A use case is one way you use AI at work: the problem it solves, the tool you use and the hours it saves
          you every week. Your manager reviews each one.
        </p>
        <Link
          to="/my-use-cases/new"
          className="mt-5 inline-block rounded-md bg-indigo-600 px-4 py-2.5 font-semibold text-white hover:bg-indigo-700"
        >
          Add your first use case
        </Link>
      </div>
    )
  }

  return (
    <ul className="space-y-4" aria-label="My use cases">
      {useCases.map((useCase) => (
        <UseCaseCard key={useCase.id} useCase={useCase} onDelete={onDelete} />
      ))}
    </ul>
  )
}
