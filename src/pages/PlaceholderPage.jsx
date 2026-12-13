export default function PlaceholderPage({ title, text }) {
  return (
    <div>
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="mt-2 text-slate-600">{text}</p>
    </div>
  )
}
