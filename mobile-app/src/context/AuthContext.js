import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import * as authService from '../auth/authService.js'

const AuthContext = createContext(null)

/**
 * Provides authentication state, role helpers, and login/logout actions to the app.
 *
 * @param {object} props - Component props.
 * @param {React.ReactNode} props.children - Descendant components.
 * @returns {React.JSX.Element} Context provider wrapping the application tree.
 */
export function AuthProvider ({ children }) {
  const [user, setUser] = useState(null)
  const [isBootstrapping, setIsBootstrapping] = useState(true)

  useEffect(() => {
    let isMounted = true

    async function bootstrapSession () {
      try {
        const session = await authService.restoreSession()
        if (isMounted) {
          setUser(session?.user || null)
        }
      } catch {
        if (isMounted) {
          setUser(null)
        }
      } finally {
        if (isMounted) {
          setIsBootstrapping(false)
        }
      }
    }

    bootstrapSession()

    return () => {
      isMounted = false
    }
  }, [])

  /**
   * Authenticates a staff member or manager and updates the active session user.
   *
   * @param {string} email - Staff email address.
   * @param {string} password - Staff account password.
   * @returns {Promise<import('../models/StaffUserModel.js').default>} Authenticated user model.
   */
  const login = useCallback(async (email, password) => {
    const session = await authService.login(email, password)
    setUser(session.user)
    return session.user
  }, [])

  /**
   * Signs out the current user and clears persisted credentials.
   *
   * @returns {Promise<void>} Resolves once local session state is cleared.
   */
  const logout = useCallback(async () => {
    await authService.logout()
    setUser(null)
  }, [])

  const isAuthenticated = Boolean(user)
  const isManager = Boolean(user && user.isManager())

  const value = useMemo(() => ({
    user,
    isBootstrapping,
    isAuthenticated,
    isManager,
    login,
    logout
  }), [user, isBootstrapping, isAuthenticated, isManager, login, logout])

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

/**
 * Accesses the current authentication state and actions from AuthContext.
 *
 * @returns {{
 *   user: import('../models/StaffUserModel.js').default | null,
 *   isBootstrapping: boolean,
 *   isAuthenticated: boolean,
 *   isManager: boolean,
 *   login: (email: string, password: string) => Promise<import('../models/StaffUserModel.js').default>,
 *   logout: () => Promise<void>
 * }} Authentication context value.
 */
export function useAuth () {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
