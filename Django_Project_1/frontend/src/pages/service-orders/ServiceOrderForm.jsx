import { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import client from '../../api/client'

export default function ServiceOrderForm() {
  const navigate = useNavigate()
  const [vehicles, setVehicles] = useState([])
  const [form, setForm] = useState({ vehicle: '', issue_description: '', labor_cost: '0', notes: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    client.get('/vehicles/')
      .then(res => setVehicles(res.data.results ?? res.data))
      .catch(err => setError(err.message))
  }, [])

  const handleChange = e => setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))

  const handleSubmit = async e => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await client.post('/service-orders/', form)
      navigate(`/service-orders/${res.data.id}`)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-lg">
      <div className="page-header">
        <h1 className="page-title">New Service Order</h1>
        <Link to="/service-orders" className="btn-secondary">← Back</Link>
      </div>

      <div className="card p-6">
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
            {error}
          </div>
        )}

        {vehicles.length === 0 && !error && (
          <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 text-yellow-700 rounded-lg text-sm">
            No vehicles registered yet.{' '}
            <Link to="/vehicles/new" className="underline font-medium">Register a vehicle first.</Link>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="form-label">Vehicle *</label>
            <select name="vehicle" value={form.vehicle} onChange={handleChange} required className="form-select">
              <option value="">Select a vehicle…</option>
              {vehicles.map(v => (
                <option key={v.id} value={v.id}>
                  {v.license_plate} — {v.year} {v.make} {v.model} ({v.owner_name})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="form-label">Issue Description *</label>
            <textarea
              name="issue_description"
              value={form.issue_description}
              onChange={handleChange}
              required
              rows={4}
              className="form-textarea"
              placeholder="Describe the vehicle's problem or required service…"
            />
          </div>

          <div>
            <label className="form-label">Labour Cost (₹)</label>
            <input
              name="labor_cost"
              type="number"
              min="0"
              step="0.01"
              value={form.labor_cost}
              onChange={handleChange}
              className="form-input"
              placeholder="0.00"
            />
          </div>

          <div>
            <label className="form-label">Internal Notes</label>
            <textarea
              name="notes"
              value={form.notes}
              onChange={handleChange}
              rows={2}
              className="form-textarea"
              placeholder="Any additional notes for the workshop…"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="submit" disabled={loading || vehicles.length === 0} className="btn-primary flex-1">
              {loading ? 'Creating…' : 'Create Service Order'}
            </button>
            <Link to="/service-orders" className="btn-secondary flex-1 text-center">Cancel</Link>
          </div>
        </form>
      </div>
    </div>
  )
}
