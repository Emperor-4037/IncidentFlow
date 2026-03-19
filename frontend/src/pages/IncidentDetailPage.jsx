import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { incidentsApi, usersApi } from '../lib/api'
import { SeverityBadge, StatusBadge } from '../components/Badges'
import { useAuth } from '../context/AuthContext'

const STATUSES = ['open', 'investigating', 'identified', 'monitoring', 'resolved', 'closed']
const SEVERITIES = ['critical', 'high', 'medium', 'low']

function timelineItems(incident) {
  const items = [
    ...(incident.comments || []).map((c) => ({ type: 'comment', ...c })),
    ...(incident.audit_logs || []).map((a) => ({ type: 'audit', ...a })),
  ]
  return items.sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
}

function formatTime(d) {
  return new Date(d).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

function auditDescription(log) {
  const d = log.details || {}
  if (log.action === 'incident_created') return `Created incident with severity ${d.severity}`
  if (log.action === 'comment_added') return `Left a comment`
  if (log.action === 'incident_updated') {
    const parts = []
    if (d.status) parts.push(`Status changed: ${d.status.from} → ${d.status.to}`)
    if (d.severity) parts.push(`Severity changed: ${d.severity.from} → ${d.severity.to}`)
    if (d.assignee_id) parts.push(`Assigned to a responder`)
    return parts.join('; ') || 'Updated incident'
  }
  return log.action.replace(/_/g, ' ')
}

export default function IncidentDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [incident, setIncident] = useState(null)
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [editStatus, setEditStatus] = useState('')
  const [editSeverity, setEditSeverity] = useState('')
  const [editAssignee, setEditAssignee] = useState('')
  const [saving, setSaving] = useState(false)

  const canEdit = user?.role === 'admin' || user?.role === 'responder'

  useEffect(() => {
    Promise.all([
      incidentsApi.get(id),
      canEdit ? usersApi.list() : Promise.resolve([]),
    ]).then(([inc, us]) => {
      setIncident(inc)
      setEditStatus(inc.status)
      setEditSeverity(inc.severity)
      setEditAssignee(inc.assignee_id || '')
      setUsers(us)
    }).catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [id, canEdit])

  async function handleUpdate(e) {
    e.preventDefault()
    setSaving(true)
    try {
      const updated = await incidentsApi.update(id, {
        status: editStatus,
        severity: editSeverity,
        assignee_id: editAssignee || null,
      })
      setIncident(updated)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleComment(e) {
    e.preventDefault()
    if (!comment.trim()) return
    setSubmitting(true)
    try {
      await incidentsApi.addComment(id, comment.trim())
      const updated = await incidentsApi.get(id)
      setIncident(updated)
      setComment('')
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <div className="loading-container">Loading incident…</div>
  if (!incident) return <div className="error-banner">{error || 'Incident not found'}</div>

  const items = timelineItems(incident)

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
        <div>
          <button className="btn btn-secondary btn-sm" style={{ marginBottom: 'var(--space-3)' }} onClick={() => navigate('/incidents')}>
            ← Back
          </button>
          <h1 className="incident-title">{incident.title}</h1>
          <div className="incident-meta">
            <SeverityBadge severity={incident.severity} />
            <StatusBadge status={incident.status} />
            <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>
              Reported by {incident.reporter?.full_name} · {formatTime(incident.created_at)}
            </span>
          </div>
        </div>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="incident-detail-layout">
        {/* Main column */}
        <div>
          {incident.description && (
            <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
              <div className="card-header"><span className="card-title">Description</span></div>
              <p className="incident-description">{incident.description}</p>
            </div>
          )}

          {/* Timeline */}
          <div className="card">
            <div className="card-header"><span className="card-title">Activity Timeline</span></div>

            {items.length === 0 ? (
              <div className="empty-state" style={{ padding: 'var(--space-8)' }}>
                <div className="empty-state-icon">📋</div>
                <div className="empty-state-text">No activity yet</div>
              </div>
            ) : (
              <div className="timeline">
                {items.map((item) => (
                  <div key={item.id} className="timeline-item">
                    <div className={`timeline-dot ${item.type}`}>
                      {item.type === 'comment' ? '💬' : '📝'}
                    </div>
                    <div className="timeline-content">
                      <div className="timeline-header">
                        <span className="timeline-actor">{item.author?.full_name || item.actor?.full_name || 'System'}</span>
                        <span className="timeline-time">{formatTime(item.created_at)}</span>
                      </div>
                      {item.type === 'comment' ? (
                        <div className="timeline-body">{item.content}</div>
                      ) : (
                        <div className="timeline-action-text">{auditDescription(item)}</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Comment form */}
            <div className="comment-form">
              <div className="comment-form-title">Add a comment</div>
              <form onSubmit={handleComment}>
                <div className="form-group" style={{ marginBottom: 'var(--space-3)' }}>
                  <textarea
                    className="form-textarea"
                    placeholder="Write your update or comment here…"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    rows={3}
                  />
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={submitting || !comment.trim()}>
                    {submitting ? 'Posting…' : 'Post comment'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>

        {/* Side panel */}
        <div>
          {canEdit && (
            <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
              <div className="card-header"><span className="card-title">Edit Incident</span></div>
              <form onSubmit={handleUpdate}>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={editStatus} onChange={(e) => setEditStatus(e.target.value)}>
                    {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Severity</label>
                  <select className="form-select" value={editSeverity} onChange={(e) => setEditSeverity(e.target.value)}>
                    {SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <select className="form-select" value={editAssignee} onChange={(e) => setEditAssignee(e.target.value)}>
                    <option value="">Unassigned</option>
                    {users.map((u) => <option key={u.id} value={u.id}>{u.full_name} ({u.role})</option>)}
                  </select>
                </div>
                <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} disabled={saving}>
                  {saving ? 'Saving…' : 'Save changes'}
                </button>
              </form>
            </div>
          )}

          <div className="card">
            <div className="card-header"><span className="card-title">Details</span></div>
            <div>
              <div className="side-panel-item">
                <span className="side-panel-label">ID</span>
                <span className="side-panel-value" style={{ fontSize: 'var(--font-size-xs)', fontFamily: 'monospace', color: 'var(--color-text-muted)' }}>{incident.id}</span>
              </div>
              <div className="side-panel-item">
                <span className="side-panel-label">Reporter</span>
                <span className="side-panel-value">{incident.reporter?.full_name ?? '—'}</span>
              </div>
              <div className="side-panel-item">
                <span className="side-panel-label">Assignee</span>
                <span className="side-panel-value">{incident.assignee?.full_name ?? <em style={{ color: 'var(--color-text-muted)' }}>Unassigned</em>}</span>
              </div>
              <div className="side-panel-item">
                <span className="side-panel-label">Created</span>
                <span className="side-panel-value">{formatTime(incident.created_at)}</span>
              </div>
              <div className="side-panel-item">
                <span className="side-panel-label">Last updated</span>
                <span className="side-panel-value">{formatTime(incident.updated_at)}</span>
              </div>
              {incident.resolved_at && (
                <div className="side-panel-item">
                  <span className="side-panel-label">Resolved</span>
                  <span className="side-panel-value">{formatTime(incident.resolved_at)}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
