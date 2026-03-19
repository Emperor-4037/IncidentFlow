import { useEffect, useState } from 'react'
import { usersApi } from '../lib/api'
import { RoleBadge } from '../components/Badges'
import { useAuth } from '../context/AuthContext'

function formatDate(d) {
  return new Date(d).toLocaleDateString()
}

export default function UsersPage() {
  const { user: me } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editId, setEditId] = useState(null)
  const [editRole, setEditRole] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    usersApi.list()
      .then(setUsers)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  async function saveRole(userId) {
    setSaving(true)
    try {
      const updated = await usersApi.update(userId, { role: editRole })
      setUsers((us) => us.map((u) => (u.id === userId ? updated : u)))
      setEditId(null)
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  if (me?.role !== 'admin') {
    return (
      <div className="empty-state" style={{ paddingTop: '6rem' }}>
        <div className="empty-state-icon">🔒</div>
        <div className="empty-state-title">Admin access required</div>
        <div className="empty-state-text">You do not have permission to view this page.</div>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Users</h1>
        <p className="page-subtitle">Manage user roles and access</p>
      </div>

      {error && <div className="error-banner">{error}</div>}

      {loading ? (
        <div className="loading-container">Loading users…</div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="table-container" style={{ borderRadius: 0, border: 'none' }}>
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Joined</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td style={{ fontWeight: 500 }}>{u.full_name} {u.id === me.id && <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>(you)</span>}</td>
                    <td className="td-muted">{u.email}</td>
                    <td>
                      {editId === u.id ? (
                        <select
                          className="form-select"
                          style={{ width: 'auto', padding: '2px 28px 2px 8px' }}
                          value={editRole}
                          onChange={(e) => setEditRole(e.target.value)}
                        >
                          {['admin', 'responder', 'viewer'].map((r) => (
                            <option key={r} value={r}>{r}</option>
                          ))}
                        </select>
                      ) : (
                        <RoleBadge role={u.role} />
                      )}
                    </td>
                    <td>
                      <span className={`badge ${u.is_active ? 'badge-resolved' : 'badge-closed'}`}>
                        {u.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="td-muted">{formatDate(u.created_at)}</td>
                    <td>
                      {editId === u.id ? (
                        <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                          <button className="btn btn-primary btn-sm" onClick={() => saveRole(u.id)} disabled={saving}>
                            {saving ? '…' : 'Save'}
                          </button>
                          <button className="btn btn-secondary btn-sm" onClick={() => setEditId(null)}>Cancel</button>
                        </div>
                      ) : (
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => { setEditId(u.id); setEditRole(u.role) }}
                          disabled={u.id === me.id}
                        >
                          Edit role
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
