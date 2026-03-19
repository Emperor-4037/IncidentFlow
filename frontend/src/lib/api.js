/**
 * Centralized API client.
 * All requests go through /api (proxied to backend by Vite in dev).
 */

const BASE_URL = '/api/v1'

function getToken() {
  return localStorage.getItem('access_token')
}

async function request(path, options = {}) {
  const token = getToken()
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  })

  if (response.status === 401) {
    localStorage.removeItem('access_token')
    window.location.href = '/login'
    throw new Error('Unauthorized')
  }

  if (!response.ok) {
    const err = await response.json().catch(() => ({ detail: 'Request failed' }))
    throw new Error(err.detail || 'Request failed')
  }

  if (response.status === 204) return null
  return response.json()
}

// Auth
export const authApi = {
  login: (email, password) => {
    const body = new URLSearchParams({ username: email, password })
    return fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    }).then(async (r) => {
      if (!r.ok) {
        const err = await r.json().catch(() => ({}))
        throw new Error(err.detail || 'Login failed')
      }
      return r.json()
    })
  },
  register: (data) => request('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
}

// Users
export const usersApi = {
  me: () => request('/users/me'),
  list: () => request('/users'),
  update: (id, data) => request(`/users/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
}

// Incidents
export const incidentsApi = {
  list: (params = {}) => {
    const qs = new URLSearchParams(
      Object.fromEntries(Object.entries(params).filter(([, v]) => v !== null && v !== undefined && v !== ''))
    ).toString()
    return request(`/incidents${qs ? `?${qs}` : ''}`)
  },
  get: (id) => request(`/incidents/${id}`),
  create: (data) => request('/incidents', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => request(`/incidents/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  addComment: (id, content) =>
    request(`/incidents/${id}/comments`, { method: 'POST', body: JSON.stringify({ content }) }),
}

// Dashboard
export const dashboardApi = {
  stats: () => request('/dashboard/stats'),
}
