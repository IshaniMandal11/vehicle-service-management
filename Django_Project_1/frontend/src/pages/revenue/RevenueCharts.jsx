import { useEffect, useState } from 'react'
import {
  ResponsiveContainer, BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from 'recharts'
import client from '../../api/client'
import LoadingSpinner from '../../components/LoadingSpinner'

const TABS = [
  { key: 'daily',   label: 'Daily (Last 30 Days)',  chart: 'line', color: '#3b82f6' },
  { key: 'monthly', label: 'Monthly',               chart: 'bar',  color: '#8b5cf6' },
  { key: 'yearly',  label: 'Yearly',                chart: 'bar',  color: '#10b981' },
]

const fmt = (val) =>
  `₹${Number(val).toLocaleString('en-IN', { minimumFractionDigits: 0 })}`

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-slate-200 shadow-lg rounded-lg px-4 py-3 text-sm">
      <p className="font-semibold text-slate-700 mb-1">{label}</p>
      <p className="text-blue-600">Revenue: <strong>{fmt(payload[0]?.value ?? 0)}</strong></p>
      {payload[1] && (
        <p className="text-slate-500">Orders: <strong>{payload[1]?.value}</strong></p>
      )}
    </div>
  )
}

export default function RevenueCharts() {
  const [activeTab, setActiveTab] = useState('monthly')
  const [data, setData] = useState({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (data[activeTab]) return
    setLoading(true)
    setError('')
    client.get(`/revenue/${activeTab}/`)
      .then(res => setData(prev => ({ ...prev, [activeTab]: res.data })))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }, [activeTab])

  const currentData = data[activeTab] || []
  const tab = TABS.find(t => t.key === activeTab)
  const totalRevenue = currentData.reduce((s, d) => s + d.revenue, 0)
  const totalOrders = currentData.reduce((s, d) => s + d.orders, 0)

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Revenue Analytics</h1>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-6">
        <div className="card p-4">
          <p className="text-sm text-slate-500">Period Revenue</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{fmt(totalRevenue)}</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-slate-500">Paid Orders</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{totalOrders}</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-slate-500">Avg per Order</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            {totalOrders ? fmt(totalRevenue / totalOrders) : '₹0'}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="card overflow-hidden">
        <div className="flex border-b border-slate-200">
          {TABS.map(t => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              className={`px-5 py-3.5 text-sm font-medium transition-colors ${
                activeTab === t.key
                  ? 'border-b-2 border-blue-600 text-blue-600 bg-blue-50'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="p-6">
          {error && <p className="text-red-600 text-sm">{error}</p>}
          {loading ? <LoadingSpinner /> : (
            currentData.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-slate-400">
                <p className="text-4xl mb-3">📊</p>
                <p className="font-medium">No revenue data yet</p>
                <p className="text-sm mt-1">Process payments on service orders to see revenue here.</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={360}>
                {tab.chart === 'line' ? (
                  <LineChart data={currentData} margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                    <YAxis tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="revenue"
                      name="Revenue (₹)"
                      stroke={tab.color}
                      strokeWidth={2.5}
                      dot={{ r: 4 }}
                      activeDot={{ r: 6 }}
                    />
                    <Line type="monotone" dataKey="orders" name="Orders" stroke="#f59e0b" strokeWidth={1.5} strokeDasharray="4 2" dot={false} />
                  </LineChart>
                ) : (
                  <BarChart data={currentData} margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                    <YAxis tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend />
                    <Bar dataKey="revenue" name="Revenue (₹)" fill={tab.color} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="orders" name="Orders" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                  </BarChart>
                )}
              </ResponsiveContainer>
            )
          )}
        </div>
      </div>
    </div>
  )
}
