import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import client from '../../api/client'
import StatusBadge from '../../components/StatusBadge'
import LoadingSpinner from '../../components/LoadingSpinner'

export default function ComponentList() {
  const [components, setComponents] = useState([])
  const [filter, setFilter] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchComponents = () => {
    setLoading(true)
    const params = {}
    if (filter) params.component_type = filter
    if (search) params.search = search
    client.get('/components/', { params })
      .then(res => setComponents(res.data.results ?? res.data))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchComponents() }, [filter, search])

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this component?')) return
    try {
      await client.delete(`/components/${id}/`)
      setComponents(prev => prev.filter(c => c.id !== id))
    } catch (err) {
      alert(err.message)
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <Link to="/components/new" className="btn-primary">+ Add Component</Link>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <input
          type="text"
          placeholder="Search components…"
          className="form-input max-w-xs"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <select className="form-select max-w-xs" value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="">All Types</option>
          <option value="new">New Part</option>
          <option value="repair">Repair Service</option>
        </select>
      </div>

      {error && <div className="text-red-600 text-sm mb-4">{error}</div>}

      {loading ? <LoadingSpinner /> : (
        <div className="card overflow-hidden">
          {components.length === 0 ? (
            <p className="text-center text-slate-400 py-12">No components found.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  {['Name', 'Type', 'Price', 'Description', 'Actions'].map(h => (
                    <th key={h} className="text-left px-4 py-3 font-semibold text-slate-600">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {components.map(c => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">{c.name}</td>
                    <td className="px-4 py-3"><StatusBadge value={c.component_type} /></td>
                    <td className="px-4 py-3 font-semibold text-slate-700">
                      ₹{Number(c.price).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3 text-slate-500 max-w-xs truncate">{c.description || '—'}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <Link to={`/components/${c.id}/edit`} className="btn-secondary py-1 px-3">Edit</Link>
                        <button onClick={() => handleDelete(c.id)} className="btn-danger py-1 px-3">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  )
}
