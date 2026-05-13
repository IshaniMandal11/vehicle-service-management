import { useEffect, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import client from '../../api/client'
import StatusBadge from '../../components/StatusBadge'
import LoadingSpinner from '../../components/LoadingSpinner'

const fmt = (n) =>
  `₹${Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

const STATUS_FLOW = ['pending', 'in_progress', 'completed']

export default function ServiceOrderDetail() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [order, setOrder] = useState(null)
  const [components, setComponents] = useState([])
  const [selectedComponent, setSelectedComponent] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [laborCost, setLaborCost] = useState('')
  const [editingLabor, setEditingLabor] = useState(false)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [error, setError] = useState('')
  const [paymentSuccess, setPaymentSuccess] = useState(null)

  const fetchOrder = () =>
    client.get(`/service-orders/${id}/`).then(res => {
      setOrder(res.data)
      setLaborCost(res.data.labor_cost)
    })

  useEffect(() => {
    Promise.all([
      fetchOrder(),
      client.get('/components/').then(res => setComponents(res.data.results ?? res.data)),
    ])
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }, [id])

  const withAction = async (fn) => {
    setActionLoading(true)
    setError('')
    try {
      await fn()
    } catch (err) {
      setError(err.message)
    } finally {
      setActionLoading(false)
    }
  }

  const handleAddItem = () =>
    withAction(async () => {
      if (!selectedComponent) throw new Error('Please select a component.')
      const res = await client.post(`/service-orders/${id}/add-item/`, {
        component_id: selectedComponent,
        quantity,
      })
      setOrder(res.data)
      setSelectedComponent('')
      setQuantity(1)
    })

  const handleRemoveItem = (itemId) =>
    withAction(async () => {
      const res = await client.post(`/service-orders/${id}/remove-item/`, { item_id: itemId })
      setOrder(res.data)
    })

  const handleStatusChange = (newStatus) =>
    withAction(async () => {
      const res = await client.post(`/service-orders/${id}/update-status/`, { status: newStatus })
      setOrder(res.data)
    })

  const handleSaveLabor = () =>
    withAction(async () => {
      const res = await client.patch(`/service-orders/${id}/`, { labor_cost: laborCost })
      setOrder(res.data)
      setEditingLabor(false)
    })

  const handlePay = () =>
    withAction(async () => {
      const res = await client.post(`/service-orders/${id}/pay/`)
      setOrder(res.data.order)
      setPaymentSuccess(res.data)
    })

  if (loading) return <LoadingSpinner />
  if (!order) return <div className="text-red-600">Order not found.</div>

  const isPaid = order.status === 'paid'
  const currentStepIdx = STATUS_FLOW.indexOf(order.status)
  const nextStatus = STATUS_FLOW[currentStepIdx + 1]

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="page-header">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="page-title">Service Order #{order.id}</h1>
            <StatusBadge value={order.status} />
          </div>
          <p className="text-slate-400 text-sm mt-1">
            Created {new Date(order.created_at).toLocaleString('en-IN')}
          </p>
        </div>
        <Link to="/service-orders" className="btn-secondary">← Back</Link>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Payment success banner */}
      {paymentSuccess && (
        <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-xl flex items-start gap-3">
          <span className="text-2xl">✅</span>
          <div>
            <p className="font-semibold text-emerald-800">Payment Successful!</p>
            <p className="text-emerald-700 text-sm mt-0.5">
              Amount collected: <strong>{fmt(paymentSuccess.amount_paid)}</strong>
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: vehicle + issue */}
        <div className="lg:col-span-2 space-y-4">

          {/* Vehicle info */}
          <div className="card p-5">
            <h2 className="font-semibold text-slate-700 mb-3 flex items-center gap-2">🚗 Vehicle Information</h2>
            <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
              {[
                ['License Plate', order.vehicle_info?.license_plate],
                ['Make & Model', `${order.vehicle_info?.make} ${order.vehicle_info?.model}`],
                ['Year', order.vehicle_info?.year],
                ['Owner', order.vehicle_info?.owner_name],
                ['Phone', order.vehicle_info?.owner_phone],
                ['Email', order.vehicle_info?.owner_email || '—'],
              ].map(([label, val]) => (
                <div key={label}>
                  <p className="text-slate-400">{label}</p>
                  <p className="font-medium text-slate-900">{val}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Issue description */}
          <div className="card p-5">
            <h2 className="font-semibold text-slate-700 mb-2">🛠️ Issue Description</h2>
            <p className="text-slate-700 text-sm leading-relaxed">{order.issue_description}</p>
            {order.notes && (
              <div className="mt-3 pt-3 border-t border-slate-100">
                <p className="text-xs text-slate-400 mb-1">Workshop Notes</p>
                <p className="text-sm text-slate-600">{order.notes}</p>
              </div>
            )}
          </div>

          {/* Components / Items */}
          <div className="card">
            <div className="px-5 py-4 border-b border-slate-100">
              <h2 className="font-semibold text-slate-700">🔧 Components & Services</h2>
            </div>

            {order.items.length === 0 ? (
              <p className="text-slate-400 text-sm text-center py-6">No components added yet.</p>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-slate-50">
                  <tr>
                    {['Component', 'Type', 'Unit Price', 'Qty', 'Subtotal', ''].map(h => (
                      <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold text-slate-500">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {order.items.map(item => (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium text-slate-900">{item.component_name}</td>
                      <td className="px-4 py-3"><StatusBadge value={item.component_type} /></td>
                      <td className="px-4 py-3 text-slate-600">{fmt(item.price_at_time)}</td>
                      <td className="px-4 py-3 text-slate-600">{item.quantity}</td>
                      <td className="px-4 py-3 font-semibold text-slate-800">{fmt(item.subtotal)}</td>
                      <td className="px-4 py-3">
                        {!isPaid && (
                          <button
                            onClick={() => handleRemoveItem(item.id)}
                            disabled={actionLoading}
                            className="text-red-500 hover:text-red-700 text-xs font-medium"
                          >
                            Remove
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {/* Add component row */}
            {!isPaid && (
              <div className="px-5 py-4 border-t border-slate-100 bg-slate-50 rounded-b-xl">
                <p className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wide">Add Component</p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <select
                    value={selectedComponent}
                    onChange={e => setSelectedComponent(e.target.value)}
                    className="form-select flex-1"
                  >
                    <option value="">Select component…</option>
                    {components.map(c => (
                      <option key={c.id} value={c.id}>
                        [{c.component_type === 'new' ? 'New Part' : 'Repair Svc'}] {c.name} — {fmt(c.price)}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="1"
                    value={quantity}
                    onChange={e => setQuantity(Number(e.target.value))}
                    className="form-input w-20"
                    placeholder="Qty"
                  />
                  <button
                    onClick={handleAddItem}
                    disabled={actionLoading || !selectedComponent}
                    className="btn-primary whitespace-nowrap"
                  >
                    {actionLoading ? '…' : '+ Add'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: price + actions */}
        <div className="space-y-4">
          {/* Price breakdown */}
          <div className="card p-5">
            <h2 className="font-semibold text-slate-700 mb-4">💰 Price Breakdown</h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Parts Cost</span>
                <span className="font-medium">{fmt(order.parts_cost)}</span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-slate-500">Labour Cost</span>
                {editingLabor && !isPaid ? (
                  <div className="flex gap-1.5 items-center">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={laborCost}
                      onChange={e => setLaborCost(e.target.value)}
                      className="form-input w-24 text-right py-1 text-xs"
                    />
                    <button onClick={handleSaveLabor} className="btn-primary py-1 px-2 text-xs">Save</button>
                    <button onClick={() => setEditingLabor(false)} className="btn-secondary py-1 px-2 text-xs">✕</button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{fmt(order.labor_cost)}</span>
                    {!isPaid && (
                      <button onClick={() => setEditingLabor(true)} className="text-blue-500 text-xs hover:underline">edit</button>
                    )}
                  </div>
                )}
              </div>

              <div className="flex justify-between pt-3 border-t border-slate-200">
                <span className="font-bold text-slate-800">Total</span>
                <span className="font-bold text-lg text-slate-900">{fmt(order.total_cost)}</span>
              </div>
            </div>
          </div>

          {/* Status progression */}
          {!isPaid && (
            <div className="card p-5">
              <h2 className="font-semibold text-slate-700 mb-3">📍 Order Status</h2>
              <div className="space-y-2">
                {STATUS_FLOW.map((s, i) => (
                  <div
                    key={s}
                    className={`flex items-center gap-2 text-sm ${
                      order.status === s ? 'text-blue-600 font-semibold' :
                      i < currentStepIdx ? 'text-emerald-600' : 'text-slate-400'
                    }`}
                  >
                    <span>{i < currentStepIdx ? '✅' : order.status === s ? '🔵' : '⬜'}</span>
                    <span className="capitalize">{s.replace('_', ' ')}</span>
                  </div>
                ))}
              </div>
              {nextStatus && (
                <button
                  onClick={() => handleStatusChange(nextStatus)}
                  disabled={actionLoading}
                  className="btn-secondary w-full mt-4 text-sm"
                >
                  Mark as {nextStatus.replace('_', ' ')} →
                </button>
              )}
            </div>
          )}

          {/* Payment */}
          {!isPaid ? (
            <div className="card p-5 border-emerald-200">
              <h2 className="font-semibold text-slate-700 mb-2">💳 Payment</h2>
              <p className="text-xs text-slate-400 mb-4">
                Simulated payment — no real transaction is processed.
              </p>
              <div className="flex justify-between text-sm mb-4">
                <span className="text-slate-500">Amount Due</span>
                <span className="text-xl font-bold text-emerald-700">{fmt(order.total_cost)}</span>
              </div>
              <button
                onClick={handlePay}
                disabled={actionLoading || Number(order.total_cost) === 0}
                className="btn-success w-full"
              >
                {actionLoading ? 'Processing…' : '✅ Process Payment'}
              </button>
              {Number(order.total_cost) === 0 && (
                <p className="text-xs text-slate-400 mt-2 text-center">
                  Add components or labour cost before paying.
                </p>
              )}
            </div>
          ) : (
            <div className="card p-5 bg-emerald-50 border-emerald-200">
              <p className="text-emerald-700 font-semibold text-center">✅ Paid</p>
              <p className="text-emerald-600 text-sm text-center mt-1">{fmt(order.total_cost)}</p>
              {order.paid_at && (
                <p className="text-emerald-500 text-xs text-center mt-1">
                  {new Date(order.paid_at).toLocaleString('en-IN')}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
