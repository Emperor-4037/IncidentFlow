import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { dashboardApi, incidentsApi } from '../lib/api'
import { SeverityBadge, StatusBadge } from '../components/Badges'

function StatCard({ icon, value, label, color }) {
  return (
    <div className="stat-card">
      <div className="stat-icon">{icon}</div>
      <div className="stat-value" style={{ color }}>{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  )
}

function formatRelative(dateStr) {
  const date = new Date(dateStr)
  const diff = Math.floor((Date.now() - date.getTime()) / 1000)
  if (diff < 60) return `${diff}s ago`
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return date.toLocaleDateString()
}

export default function DashboardPage() {
  const [stats, setStats] = useState(null)
  const [recent, setRecent] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      dashboardApi.stats(),
      incidentsApi.list({ limit: 5 }),
    ]).then(([s, r]) => {
      setStats(s)
      setRecent(r.items)
    }).finally(() => setLoading(false))
  }, [])

  if (loading) {
    return <div className="loading-container">Loading dashboard…</div>
  }

  const total = stats?.total ?? 0
  const open = stats?.open ?? 0
  const investigating = stats?.investigating ?? 0
  const resolved = stats?.resolved ?? 0

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Real-time overview of your incident landscape</p>
      </div>

      <div className="stats-grid">
        <StatCard icon="📋" value={total} label="Total Incidents" />
        <StatCard icon="🔴" value={open} label="Open" color="var(--color-critical)" />
        <StatCard icon="🔍" value={investigating} label="Investigating" color="var(--color-high)" />
        <StatCard icon="✅" value={resolved} label="Resolved" color="var(--color-resolved)" />
      </div>

      {stats?.by_severity && Object.keys(stats.by_severity).length > 0 && (
        <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
          <div className="card-header">
            <span className="card-title">By Severity</span>
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-5)', flexWrap: 'wrap' }}>
            {Object.entries(stats.by_severity).map(([sev, count]) => (
              <div key={sev} style={{ display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'center' }}>
                <SeverityBadge severity={sev} />
                <span style={{ fontSize: 'var(--font-size-xl)', fontWeight: 700 }}>{count}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <span className="card-title">Recent Incidents</span>
          <Link to="/incidents" className="btn btn-secondary btn-sm">View all</Link>
        </div>
        {recent.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📭</div>
            <div className="empty-state-title">No incidents yet</div>
            <div className="empty-state-text">Create one to get started</div>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Severity</th>
                  <th>Status</th>
                  <th>Reporter</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((inc) => (
                  <tr key={inc.id} onClick={() => window.location.href = `/incidents/${inc.id}`}>
                    <td style={{ fontWeight: 500 }}>{inc.title}</td>
                    <td><SeverityBadge severity={inc.severity} /></td>
                    <td><StatusBadge status={inc.status} /></td>
                    <td className="td-muted">{inc.reporter?.full_name ?? '—'}</td>
                    <td className="td-muted">{formatRelative(inc.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
