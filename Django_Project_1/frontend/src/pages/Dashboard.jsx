import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import client from '../api/client'
import StatusBadge from '../components/StatusBadge'
import LoadingSpinner from '../components/LoadingSpinner'

const StatCard = ({ label, value, icon, color }) => (
  <div className="card p-6 flex items-center gap-4">
    <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl ${color}`}>
      {icon}
    </div>
    <div>
      <p className="text-sm text-slate-500">{label}</p>
      <p className="text-2xl font-bold text-slate-900">{value}</p>
    </div>
  </div>
)

export default function Dashboard() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    client.get('/dashboard/')
      .then(res => setData(res.data))
      .catch(err => setError(err.message))
  }, [])

  if (error) return <div className="text-red-600 p-4 card">{error}</div>
  if (!data) return <LoadingSpinner text="Loading dashboard…" />

  return (
    <div className="space-y-8">
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <Link to="/service-orders/new" className="btn-primary">+ New Service Order</Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="Total Vehicles" value={data.vehicles} icon="🚗" color="bg-blue-50" />
        <StatCard label="Components" value={data.components} icon="🔧" color="bg-purple-50" />
        <StatCard label="Service Orders" value={data.service_orders} icon="📋" color="bg-orange-50" />
        <StatCard
          label="Total Revenue"
          value={`₹${Number(data.total_revenue).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
          icon="💰"
          color="bg-emerald-50"
        />
      </div>

      {/* Order status breakdown */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Pending',     value: data.pending_orders,     color: 'text-yellow-600 bg-yellow-50 border-yellow-200' },
          { label: 'In Progress', value: data.in_progress_orders, color: 'text-blue-600 bg-blue-50 border-blue-200' },
          { label: 'Completed',   value: data.completed_orders,   color: 'text-green-600 bg-green-50 border-green-200' },
          { label: 'Paid',        value: data.paid_orders,        color: 'text-emerald-600 bg-emerald-50 border-emerald-200' },
        ].map(({ label, value, color }) => (
          <div key={label} className={`rounded-xl border p-4 text-center ${color}`}>
            <p className="text-2xl font-bold">{value}</p>
            <p className="text-sm font-medium mt-1">{label}</p>
          </div>
        ))}
      </div>

      {/* Recent orders */}
      <div className="card">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h2 className="font-semibold text-slate-900">Recent Service Orders</h2>
          <Link to="/service-orders" className="text-sm text-blue-600 hover:underline">View all</Link>
        </div>
        {data.recent_orders.length === 0 ? (
          <p className="text-slate-400 text-sm text-center py-8">No service orders yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {data.recent_orders.map(order => (
              <Link
                key={order.id}
                to={`/service-orders/${order.id}`}
                className="flex items-center justify-between px-6 py-4 hover:bg-slate-50 transition-colors"
              >
                <div>
                  <p className="font-medium text-sm text-slate-900">
                    Order #{order.id} — {order.vehicle_info?.make} {order.vehicle_info?.model}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">{order.issue_description}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-slate-700">
                    ₹{Number(order.total_cost).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </span>
                  <StatusBadge value={order.status} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
