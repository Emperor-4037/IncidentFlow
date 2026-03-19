import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { incidentsApi } from '../lib/api'
import { SeverityBadge, StatusBadge } from '../components/Badges'

const SEVERITIES = ['', 'critical', 'high', 'medium', 'low']
const STATUSES = ['', 'open', 'investigating', 'identified', 'monitoring', 'resolved', 'closed']

function formatDate(d) {
  return new Date(d).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })
}

export default function IncidentsPage() {
  const navigate = useNavigate()
  const [incidents, setIncidents] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [severity, setSeverity] = useState('')
  const [page, setPage] = useState(0)
  const LIMIT = 20

  const fetchIncidents = useCallback(() => {
    setLoading(true)
    setError('')
    incidentsApi
      .list({ search: search || null, status: status || null, severity: severity || null, skip: page * LIMIT, limit: LIMIT })
      .then((data) => {
        setIncidents(data.items)
        setTotal(data.total)
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [search, status, severity, page])

  useEffect(() => { fetchIncidents() }, [fetchIncidents])

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 'var(--space-4)' }}>
        <div>
          <h1 className="page-title">Incidents</h1>
          <p className="page-subtitle">{total} incident{total !== 1 ? 's' : ''} found</p>
        </div>
        <button className="btn btn-primary" onClick={() => navigate('/incidents/new')}>
          ➕ New Incident
        </button>
      </div>

      <div className="filter-bar">
        <input
          className="form-input filter-search"
          placeholder="Search title or description…"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(0) }}
        />
        <select className="form-select" value={severity} onChange={(e) => { setSeverity(e.target.value); setPage(0) }}>
          {SEVERITIES.map((s) => <option key={s} value={s}>{s || 'All severities'}</option>)}
        </select>
        <select className="form-select" value={status} onChange={(e) => { setStatus(e.target.value); setPage(0) }}>
          {STATUSES.map((s) => <option key={s} value={s}>{s || 'All statuses'}</option>)}
        </select>
        <button className="btn btn-secondary btn-sm" onClick={fetchIncidents}>Refresh</button>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div className="loading-container">Loading…</div>
        ) : incidents.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🔎</div>
            <div className="empty-state-title">No incidents match your filters</div>
            <div className="empty-state-text">Try adjusting the search or filters above</div>
          </div>
        ) : (
          <div className="table-container" style={{ borderRadius: 0, border: 'none' }}>
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Severity</th>
                  <th>Status</th>
                  <th>Assignee</th>
                  <th>Created</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {incidents.map((inc) => (
                  <tr key={inc.id} onClick={() => navigate(`/incidents/${inc.id}`)}>
                    <td style={{ fontWeight: 500, maxWidth: 320 }}>
                      <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {inc.title}
                      </span>
                    </td>
                    <td><SeverityBadge severity={inc.severity} /></td>
                    <td><StatusBadge status={inc.status} /></td>
                    <td className="td-muted">{inc.assignee?.full_name ?? <span style={{ fontStyle: 'italic' }}>Unassigned</span>}</td>
                    <td className="td-muted">{formatDate(inc.created_at)}</td>
                    <td className="td-muted">{formatDate(inc.updated_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {total > LIMIT && (
        <div className="pagination">
          <span>Showing {page * LIMIT + 1}–{Math.min((page + 1) * LIMIT, total)} of {total}</span>
          <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
            <button className="btn btn-secondary btn-sm" disabled={page === 0} onClick={() => setPage(p => p - 1)}>← Prev</button>
            <button className="btn btn-secondary btn-sm" disabled={(page + 1) * LIMIT >= total} onClick={() => setPage(p => p + 1)}>Next →</button>
          </div>
        </div>
      )}
    </div>
  )
}
