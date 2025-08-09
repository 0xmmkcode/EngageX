'use client'

import { createContext, useContext, useEffect, useState, ReactNode } from 'react'

interface User {
  id: string
  username: string
  email: string
  role: string
  permissions: {
    dashboard: boolean
    users: boolean
    settings: boolean
    botControl: boolean
    userManagement: boolean
  }
  lastLogin?: string
}

interface AuthContextType {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (username: string, password: string) => Promise<any>
  logout: () => void
  refreshToken: () => Promise<boolean>
  hasPermission: (permission: string) => boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // Check if user is authenticated
  const isAuthenticated = !!user

  // Check if user has specific permission
  const hasPermission = (permission: string): boolean => {
    if (!user) return false
    if (user.role === 'super_admin') return true
    return user.permissions[permission as keyof typeof user.permissions] === true
  }

  // Login function
  const login = async (username: string, password: string) => {
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ username, password }),
      })

      const data = await response.json()

      if (data.success) {
        setUser(data.user)
        // Store token in localStorage for API calls
        if (data.token) {
          localStorage.setItem('token', data.token)
        }
      }

      return data
    } catch (error) {
      console.error('Login error:', error)
      return { success: false, message: 'Network error. Please try again.' }
    }
  }

  // Logout function
  const logout = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      })
    } catch (error) {
      console.error('Logout error:', error)
    } finally {
      setUser(null)
      localStorage.removeItem('token')
    }
  }

  // Refresh token function
  const refreshToken = async (): Promise<boolean> => {
    try {
      const response = await fetch('/api/auth/refresh', {
        method: 'POST',
        credentials: 'include',
      })

      const data = await response.json()

      if (data.success) {
        setUser(data.user)
        if (data.token) {
          localStorage.setItem('token', data.token)
        }
        return true
      }

      return false
    } catch (error) {
      console.error('Token refresh error:', error)
      return false
    }
  }

  // Get current user
  const getCurrentUser = async () => {
    try {
      const token = localStorage.getItem('token')
      if (!token) {
        console.log('No token found, user needs to log in')
        setIsLoading(false)
        return
      }

      const response = await fetch('/api/auth/me', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        credentials: 'include',
      })

      if (response.ok) {
        const data = await response.json()
        if (data.success) {
          setUser(data.user)
        } else {
          // Try to refresh token
          const refreshed = await refreshToken()
          if (!refreshed) {
            localStorage.removeItem('token')
          }
        }
      } else if (response.status === 401) {
        // Try to refresh token
        const refreshed = await refreshToken()
        if (!refreshed) {
          localStorage.removeItem('token')
        }
      }
    } catch (error) {
      console.error('Get current user error:', error)
    } finally {
      setIsLoading(false)
    }
  }

  // Initialize auth state
  useEffect(() => {
    getCurrentUser()
  }, [])

  // Auto refresh token every 23 hours
  useEffect(() => {
    if (isAuthenticated) {
      const interval = setInterval(() => {
        refreshToken()
      }, 23 * 60 * 60 * 1000) // 23 hours

      return () => clearInterval(interval)
    }
  }, [isAuthenticated])

  const value: AuthContextType = {
    user,
    isAuthenticated,
    isLoading,
    login,
    logout,
    refreshToken,
    hasPermission,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}