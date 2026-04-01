'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import Cookies from 'js-cookie'
import api from '@/lib/api'

interface User {
  id: string
  name: string
  email: string
}

interface AuthContextType {
  user: User | null
  token: string | null
  login: (email: string, password: string) => Promise<void>
  register: (name: string, email: string, password: string) => Promise<void>
  logout: () => void
  loading: boolean
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const storedToken = Cookies.get('mg_token')
    if (storedToken) {
      setToken(storedToken)
      api.get('/api/auth/me').then((res) => {
        setUser(res.data.user)
      }).catch(() => {
        Cookies.remove('mg_token')
      }).finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [])

  async function login(email: string, password: string) {
    const res = await api.post('/api/auth/login', { email, password })
    const { user, token } = res.data
    setUser(user)
    setToken(token)
    Cookies.set('mg_token', token, { expires: 7 })
  }

  async function register(name: string, email: string, password: string) {
    const res = await api.post('/api/auth/register', { name, email, password })
    const { user, token } = res.data
    setUser(user)
    setToken(token)
    Cookies.set('mg_token', token, { expires: 7 })
  }

  function logout() {
    setUser(null)
    setToken(null)
    Cookies.remove('mg_token')
    window.location.href = '/login'
  }

  return (
    <AuthContext.Provider value={{ user, token, login, register, logout, loading }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
