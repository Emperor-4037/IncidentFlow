import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { incidentsApi } from '../lib/api'

export default function CreateIncidentPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ title: '', description: '', severity: 'medium' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function handleChange(e) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.title.trim()) {
      setError('Title is required')
      return
    }
    setError('')
    setLoading(true)
    try {
      const incident = await incidentsApi.create(form)
      navigate(`/incidents/${incident.id}`)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ maxWidth: 680 }}>
      <div className="page-header">
        <button className="btn btn-secondary btn-sm" style={{ marginBottom: 'var(--space-3)' }} onClick={() => navigate('/incidents')}>
          ← Back
        </button>
        <h1 className="page-title">Create Incident</h1>
        <p className="page-subtitle">File a new incident to begin tracking and response</p>
      </div>

      <div className="card">
        {error && <div className="error-banner">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="title">Title *</label>
            <input
              id="title"
              name="title"
              className="form-input"
              placeholder="e.g. Database replication lag spike"
              value={form.title}
              onChange={handleChange}
              required
              maxLength={255}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="description">Description</label>
            <textarea
              id="description"
              name="description"
              className="form-textarea"
              placeholder="Describe what is happening, impact, and any initial observations…"
              value={form.description}
              onChange={handleChange}
              rows={5}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="severity">Severity</label>
            <select
              id="severity"
              name="severity"
              className="form-select"
              value={form.severity}
              onChange={handleChange}
            >
              <option value="critical">🔴 Critical – Severe impact, service down</option>
              <option value="high">🟠 High – Major degradation</option>
              <option value="medium">🟡 Medium – Moderate impact</option>
              <option value="low">🟢 Low – Minor / cosmetic issue</option>
            </select>
          </div>

          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={() => navigate('/incidents')}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Creating…' : 'Create Incident'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
