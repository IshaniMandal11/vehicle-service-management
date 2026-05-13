import { useEffect, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import client from '../../api/client'

const EMPTY = {
  license_plate: '',
  make: '',
  model: '',
  year: new Date().getFullYear(),
  owner_name: '',
  owner_phone: '',
  owner_email: '',
}

export default function VehicleForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = Boolean(id)

  const [form, setForm] = useState(EMPTY)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isEdit) return
    client.get(`/vehicles/${id}/`)
      .then(res => setForm({
        license_plate: res.data.license_plate,
        make: res.data.make,
        model: res.data.model,
        year: res.data.year,
        owner_name: res.data.owner_name,
        owner_phone: res.data.owner_phone,
        owner_email: res.data.owner_email || '',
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
        await client.put(`/vehicles/${id}/`, form)
      } else {
        await client.post('/vehicles/', form)
      }
      navigate('/vehicles')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-lg">
      <div className="page-header">
        <h1 className="page-title">{isEdit ? 'Edit Vehicle' : 'Register Vehicle'}</h1>
        <Link to="/vehicles" className="btn-secondary">← Back</Link>
      </div>

      <div className="card p-6">
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="form-label">License Plate *</label>
            <input
              name="license_plate"
              value={form.license_plate}
              onChange={handleChange}
              required
              className="form-input uppercase"
              placeholder="e.g. MH-01-AB-1234"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="form-label">Make *</label>
              <input name="make" value={form.make} onChange={handleChange} required className="form-input" placeholder="Toyota" />
            </div>
            <div>
              <label className="form-label">Model *</label>
              <input name="model" value={form.model} onChange={handleChange} required className="form-input" placeholder="Corolla" />
            </div>
          </div>

          <div>
            <label className="form-label">Year *</label>
            <input
              name="year"
              type="number"
              min="1900"
              max={new Date().getFullYear() + 1}
              value={form.year}
              onChange={handleChange}
              required
              className="form-input"
            />
          </div>

          <div>
            <label className="form-label">Owner Name *</label>
            <input name="owner_name" value={form.owner_name} onChange={handleChange} required className="form-input" placeholder="Full name" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="form-label">Phone *</label>
              <input name="owner_phone" value={form.owner_phone} onChange={handleChange} required className="form-input" placeholder="+91 9999999999" />
            </div>
            <div>
              <label className="form-label">Email</label>
              <input name="owner_email" type="email" value={form.owner_email} onChange={handleChange} className="form-input" placeholder="optional@email.com" />
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="submit" disabled={loading} className="btn-primary flex-1">
              {loading ? 'Saving…' : isEdit ? 'Update Vehicle' : 'Register Vehicle'}
            </button>
            <Link to="/vehicles" className="btn-secondary flex-1 text-center">Cancel</Link>
          </div>
        </form>
      </div>
    </div>
  )
}
