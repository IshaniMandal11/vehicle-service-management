const CONFIG = {
  pending:     { label: 'Pending',     cls: 'bg-yellow-100 text-yellow-800' },
  in_progress: { label: 'In Progress', cls: 'bg-blue-100 text-blue-800' },
  completed:   { label: 'Completed',   cls: 'bg-green-100 text-green-800' },
  paid:        { label: 'Paid',        cls: 'bg-emerald-100 text-emerald-800' },
  new:         { label: 'New Part',    cls: 'bg-purple-100 text-purple-800' },
  repair:      { label: 'Repair Svc',  cls: 'bg-orange-100 text-orange-800' },
}

export default function StatusBadge({ value }) {
  const { label, cls } = CONFIG[value] || { label: value, cls: 'bg-slate-100 text-slate-700' }
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${cls}`}>
      {label}
    </span>
  )
}
