import { createContext, useContext, useState, type ReactNode } from 'react'
import { api, setToken, getToken } from '@/lib/api'

type User = { id: number; name: string; email: string; role: string; display_name?: string | null }

type AuthState = {
  user: User | null
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)

  return (
    <AuthContext.Provider
      value={{
        user,
        async login(email, password) {
          const res = await api.post<{ data: { token: string; user: User } }>('/api/v1/auth/login', { email, password })
          setToken(res.data.token)
          setUser(res.data.user)
        },
        async logout() {
          try { await api.post('/api/v1/auth/logout') } catch { /* token may already be invalid */ }
          setToken(null)
          setUser(null)
        },
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}

export function hasToken() { return !!getToken() }
