import { createContext, useContext, useState, useCallback } from 'react'
import { authApi, usersApi } from '../lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(false)

  const login = useCallback(async (email, password) => {
    setLoading(true)
    try {
      const tokenData = await authApi.login(email, password)
      localStorage.setItem('access_token', tokenData.access_token)
      const me = await usersApi.me()
      setUser(me)
      return me
    } finally {
      setLoading(false)
    }
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('access_token')
    setUser(null)
  }, [])

  const fetchMe = useCallback(async () => {
    const token = localStorage.getItem('access_token')
    if (!token) return null
    try {
      const me = await usersApi.me()
      setUser(me)
      return me
    } catch {
      localStorage.removeItem('access_token')
      return null
    }
  }, [])

  return (
    <AuthContext.Provider value={{ user, setUser, login, logout, loading, fetchMe }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
