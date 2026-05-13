import { useEffect, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import client from '../../api/client'

const EMPTY = { name: '', component_type: 'new', price: '', description: '' }

export default function ComponentForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = Boolean(id)

  const [form, setForm] = useState(EMPTY)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isEdit) return
    client.get(`/components/${id}/`)
      .then(res => setForm({
        name: res.data.name,
        component_type: res.data.component_type,
        price: res.data.price,
        description: res.data.description || '',
      }))
      .catch(err => setError(err.message))
  }, [id])

  const handleChange = e => setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))

  const handleSubmit = async e => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (isEdit) {
        await client.put(`/components/${id}/`, form)
      } else {
        await client.post('/components/', form)
      }
      navigate('/components')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-lg">
      <div className="page-header">
        <h1 className="page-title">{isEdit ? 'Edit Component' : 'Add Component'}</h1>
        <Link to="/components" className="btn-secondary">← Back</Link>
      </div>

      <div className="card p-6">
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="form-label">Component Name *</label>
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              required
              className="form-input"
              placeholder="e.g. Brake Pad, Wheel Alignment"
            />
          </div>

          <div>
            <label className="form-label">Type *</label>
            <select name="component_type" value={form.component_type} onChange={handleChange} className="form-select">
              <option value="new">New Part (Purchase)</option>
              <option value="repair">Repair Service</option>
            </select>
          </div>

          <div>
            <label className="form-label">Price (₹) *</label>
            <input
              name="price"
              type="number"
              min="0"
              step="0.01"
              value={form.price}
              onChange={handleChange}
              required
              className="form-input"
              placeholder="0.00"
            />
          </div>

          <div>
            <label className="form-label">Description</label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              rows={3}
              className="form-textarea"
              placeholder="Optional details about this component…"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="submit" disabled={loading} className="btn-primary flex-1">
              {loading ? 'Saving…' : isEdit ? 'Update Component' : 'Add Component'}
            </button>
            <Link to="/components" className="btn-secondary flex-1 text-center">Cancel</Link>
          </div>
        </form>
      </div>
    </div>
  )
}
