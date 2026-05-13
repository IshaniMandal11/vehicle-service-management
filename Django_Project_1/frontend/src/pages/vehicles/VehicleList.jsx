import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import client from '../../api/client'
import LoadingSpinner from '../../components/LoadingSpinner'

export default function VehicleList() {
  const [vehicles, setVehicles] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchVehicles = () => {
    setLoading(true)
    const params = search ? { search } : {}
    client.get('/vehicles/', { params })
      .then(res => setVehicles(res.data.results ?? res.data))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchVehicles() }, [search])

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this vehicle and all associated service orders?')) return
    try {
      await client.delete(`/vehicles/${id}/`)
      setVehicles(prev => prev.filter(v => v.id !== id))
    } catch (err) {
      alert(err.message)
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Vehicles</h1>
        <Link to="/vehicles/new" className="btn-primary">+ Add Vehicle</Link>
      </div>

      <div className="mb-6">
        <input
          type="text"
          placeholder="Search by plate, make, model, owner…"
          className="form-input max-w-sm"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {error && <div className="text-red-600 text-sm mb-4">{error}</div>}

      {loading ? <LoadingSpinner /> : (
        <div className="card overflow-hidden">
          {vehicles.length === 0 ? (
            <p className="text-center text-slate-400 py-12">No vehicles registered yet.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  {['License Plate', 'Make / Model', 'Year', 'Owner', 'Phone', 'Actions'].map(h => (
                    <th key={h} className="text-left px-4 py-3 font-semibold text-slate-600">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {vehicles.map(v => (
                  <tr key={v.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono font-semibold text-slate-900">{v.license_plate}</td>
                    <td className="px-4 py-3 text-slate-700">{v.make} {v.model}</td>
                    <td className="px-4 py-3 text-slate-600">{v.year}</td>
                    <td className="px-4 py-3 text-slate-700">{v.owner_name}</td>
                    <td className="px-4 py-3 text-slate-500">{v.owner_phone}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <Link to={`/vehicles/${v.id}/edit`} className="btn-secondary py-1 px-3">Edit</Link>
                        <button onClick={() => handleDelete(v.id)} className="btn-danger py-1 px-3">Delete</button>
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
