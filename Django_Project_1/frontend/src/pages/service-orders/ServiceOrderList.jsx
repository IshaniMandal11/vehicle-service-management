import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import client from '../../api/client'
import StatusBadge from '../../components/StatusBadge'
import LoadingSpinner from '../../components/LoadingSpinner'

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'paid', label: 'Paid' },
]

export default function ServiceOrderList() {
  const [orders, setOrders] = useState([])
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchOrders = () => {
    setLoading(true)
    const params = {}
    if (statusFilter) params.status = statusFilter
    if (search) params.search = search
    client.get('/service-orders/', { params })
      .then(res => setOrders(res.data.results ?? res.data))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchOrders() }, [statusFilter, search])

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this service order?')) return
    try {
      await client.delete(`/service-orders/${id}/`)
      setOrders(prev => prev.filter(o => o.id !== id))
    } catch (err) {
      alert(err.message)
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Service Orders</h1>
        <Link to="/service-orders/new" className="btn-primary">+ New Order</Link>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <input
          type="text"
          placeholder="Search by vehicle, owner, issue…"
          className="form-input max-w-sm"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <select className="form-select max-w-xs" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          {STATUS_OPTIONS.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
        </select>
      </div>

      {error && <div className="text-red-600 text-sm mb-4">{error}</div>}

      {loading ? <LoadingSpinner /> : (
        <div className="card overflow-hidden">
          {orders.length === 0 ? (
            <p className="text-center text-slate-400 py-12">No service orders found.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  {['#', 'Vehicle', 'Issue', 'Status', 'Total', 'Date', 'Actions'].map(h => (
                    <th key={h} className="text-left px-4 py-3 font-semibold text-slate-600">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map(o => (
                  <tr key={o.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-slate-500 font-mono">#{o.id}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {o.vehicle_info?.make} {o.vehicle_info?.model}
                      <span className="block text-xs font-mono text-slate-400">{o.vehicle_info?.license_plate}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-600 max-w-xs">
                      <p className="line-clamp-2">{o.issue_description}</p>
                    </td>
                    <td className="px-4 py-3"><StatusBadge value={o.status} /></td>
                    <td className="px-4 py-3 font-semibold text-slate-800">
                      ₹{Number(o.total_cost).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3 text-slate-400 text-xs">
                      {new Date(o.created_at).toLocaleDateString('en-IN')}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <Link to={`/service-orders/${o.id}`} className="btn-secondary py-1 px-3">View</Link>
                        <button onClick={() => handleDelete(o.id)} className="btn-danger py-1 px-3">Delete</button>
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
