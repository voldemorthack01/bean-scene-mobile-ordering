import AsyncStorage from '@react-native-async-storage/async-storage'
import MenuItemModel from '../models/MenuItemModel.js'
import StaffUserModel from '../models/StaffUserModel.js'

const AUTH_TOKEN_KEY = 'bean_scene_auth_token'
const AUTH_USER_KEY = 'bean_scene_auth_user'
const MENU_CACHE_KEY = 'bean_scene_menu_cache'

/**
 * Persists the JWT token and authenticated staff user profile in AsyncStorage.
 *
 * @param {string} token - Signed JWT returned by /api/auth/login.
 * @param {Object|StaffUserModel} user - Authenticated staff user DTO or model.
 * @returns {Promise<void>} Resolves once both keys are stored.
 */
export async function saveAuthSession (token, user) {
  const userPayload = StaffUserModel.fromDto(user)
  await AsyncStorage.multiSet([
    [AUTH_TOKEN_KEY, token || ''],
    [AUTH_USER_KEY, JSON.stringify(userPayload)]
  ])
}

/**
 * Retrieves the stored JWT token from AsyncStorage.
 *
 * @returns {Promise<string|null>} Stored JWT string or null if absent.
 */
export async function getAuthToken () {
  const token = await AsyncStorage.getItem(AUTH_TOKEN_KEY)
  return token || null
}

/**
 * Retrieves and hydrates the stored staff user from AsyncStorage.
 *
 * @returns {Promise<StaffUserModel|null>} Hydrated user model or null if missing/corrupt.
 */
export async function getStoredUser () {
  const rawUser = await AsyncStorage.getItem(AUTH_USER_KEY)
  if (!rawUser) {
    return null
  }

  try {
    const parsed = JSON.parse(rawUser)
    return StaffUserModel.fromDto(parsed)
  } catch {
    return null
  }
}

/**
 * Clears the stored JWT token and user profile on logout or session expiry.
 *
 * @returns {Promise<void>} Resolves once auth keys are removed.
 */
export async function clearAuthSession () {
  await AsyncStorage.multiRemove([AUTH_TOKEN_KEY, AUTH_USER_KEY])
}

/**
 * Caches categories and menu items in AsyncStorage for offline browsing.
 *
 * @param {Array<Object>} categories - List of category DTOs.
 * @param {Array<Object|MenuItemModel>} menuItems - List of menu item DTOs or models.
 * @returns {Promise<void>} Resolves once the menu snapshot is written.
 */
export async function saveMenuCache (categories, menuItems) {
  const payload = {
    categories: Array.isArray(categories) ? categories : [],
    menuItems: Array.isArray(menuItems) ? menuItems : [],
    cachedAt: new Date().toISOString()
  }
  await AsyncStorage.setItem(MENU_CACHE_KEY, JSON.stringify(payload))
}

/**
 * Reads the offline menu cache from AsyncStorage and hydrates MenuItemModel instances.
 *
 * @returns {Promise<{ categories: Array<Object>, menuItems: Array<MenuItemModel>, cachedAt: string|null }|null>}
 * Cached menu snapshot or null when no cache exists.
 */
export async function getMenuCache () {
  const rawCache = await AsyncStorage.getItem(MENU_CACHE_KEY)
  if (!rawCache) {
    return null
  }

  try {
    const parsed = JSON.parse(rawCache)
    const categories = Array.isArray(parsed?.categories) ? parsed.categories : []
    const menuItems = Array.isArray(parsed?.menuItems)
      ? parsed.menuItems.map(MenuItemModel.fromDto).filter(Boolean)
      : []

    return {
      categories,
      menuItems,
      cachedAt: parsed?.cachedAt || null
    }
  } catch {
    return null
  }
}
