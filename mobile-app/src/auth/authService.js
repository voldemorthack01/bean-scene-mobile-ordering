import apiClient from '../api/apiClient.js'
import StaffUserModel from '../models/StaffUserModel.js'
import {
  clearAuthSession,
  getAuthToken,
  getStoredUser,
  saveAuthSession
} from './authStorage.js'

/**
 * Authenticates a staff or manager account and persists the session locally.
 *
 * @param {string} email - Staff email address.
 * @param {string} password - Staff account password.
 * @returns {Promise<{ token: string, user: StaffUserModel }>} Authenticated token and user model.
 */
export async function login (email, password) {
  const data = await apiClient.post(
    '/auth/login',
    { email: String(email || '').trim(), password },
    { auth: false }
  )

  const user = StaffUserModel.fromDto(data?.user)
  if (!data?.token || !user) {
    throw new Error('Invalid login response from server')
  }

  await saveAuthSession(data.token, user)
  return { token: data.token, user }
}

/**
 * Clears the local authentication session.
 *
 * @returns {Promise<void>} Resolves once stored credentials are removed.
 */
export async function logout () {
  await clearAuthSession()
}

/**
 * Fetches the currently authenticated staff profile from /api/auth/me.
 *
 * @param {Object} [options={}] - Optional request options (e.g. AbortController signal).
 * @returns {Promise<StaffUserModel|null>} Fresh StaffUserModel instance.
 */
export async function fetchCurrentUser (options = {}) {
  const data = await apiClient.get('/auth/me', options)
  const user = StaffUserModel.fromDto(data?.user)
  const token = await getAuthToken()

  if (token && user) {
    await saveAuthSession(token, user)
  }

  return user
}

/**
 * Restores an existing session from AsyncStorage on app launch.
 *
 * @returns {Promise<{ token: string, user: StaffUserModel }|null>} Restored session or null.
 */
export async function restoreSession () {
  const [token, user] = await Promise.all([getAuthToken(), getStoredUser()])
  if (!token || !user) {
    return null
  }

  return {
    token,
    user: StaffUserModel.fromDto(user)
  }
}
