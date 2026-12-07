import apiClient from './apiClient.js'
import MenuItemModel from '../models/MenuItemModel.js'

/**
 * Fetches all menu categories sorted by display order.
 *
 * @param {Object} [options={}] - Optional request options (e.g. AbortController signal).
 * @returns {Promise<Array<Object>>} Array of category DTO objects.
 */
export async function getCategories (options = {}) {
  const data = await apiClient.get('/categories', options)
  return Array.isArray(data?.categories) ? data.categories : []
}

/**
 * Creates a new menu category (Manager only).
 *
 * @param {{ name: string, description?: string, displayOrder?: number }} payload - Category data.
 * @param {Object} [options={}] - Optional request options.
 * @returns {Promise<Object|null>} Created category DTO.
 */
export async function createCategory (payload, options = {}) {
  const data = await apiClient.post('/categories', payload, options)
  return data?.category || null
}

/**
 * Updates an existing menu category by ID (Manager only).
 *
 * @param {string} id - Category ID.
 * @param {{ name?: string, description?: string, displayOrder?: number }} payload - Updated fields.
 * @param {Object} [options={}] - Optional request options.
 * @returns {Promise<Object|null>} Updated category DTO.
 */
export async function updateCategory (id, payload, options = {}) {
  const data = await apiClient.put(`/categories/${id}`, payload, options)
  return data?.category || null
}

/**
 * Deletes a category by ID when no menu items reference it (Manager only).
 *
 * @param {string} id - Category ID.
 * @param {Object} [options={}] - Optional request options.
 * @returns {Promise<Object>} Deletion confirmation payload.
 */
export async function deleteCategory (id, options = {}) {
  return apiClient.delete(`/categories/${id}`, options)
}

/**
 * Fetches menu items with optional category, search, and availability filters.
 *
 * @param {{ category?: string, search?: string, available?: string|boolean }} [params={}] - Query filters.
 * @param {Object} [options={}] - Optional request options (e.g. AbortController signal).
 * @returns {Promise<Array<MenuItemModel>>} Array of hydrated MenuItemModel instances.
 */
export async function getMenuItems (params = {}, options = {}) {
  const data = await apiClient.get('/menu-items', { ...options, params })
  const items = Array.isArray(data?.menuItems) ? data.menuItems : []
  return items.map(MenuItemModel.fromDto).filter(Boolean)
}

/**
 * Fetches a single menu item by ID.
 *
 * @param {string} id - Menu item ID.
 * @param {Object} [options={}] - Optional request options.
 * @returns {Promise<MenuItemModel|null>} Hydrated MenuItemModel instance or null.
 */
export async function getMenuItemById (id, options = {}) {
  const data = await apiClient.get(`/menu-items/${id}`, options)
  return MenuItemModel.fromDto(data?.menuItem)
}

/**
 * Creates a new menu item (Manager only).
 *
 * @param {Object} payload - Menu item fields.
 * @param {Object} [options={}] - Optional request options.
 * @returns {Promise<MenuItemModel|null>} Created MenuItemModel instance.
 */
export async function createMenuItem (payload, options = {}) {
  const data = await apiClient.post('/menu-items', payload, options)
  return MenuItemModel.fromDto(data?.menuItem)
}

/**
 * Updates an existing menu item by ID (Manager only).
 *
 * @param {string} id - Menu item ID.
 * @param {Object} payload - Updated menu item fields.
 * @param {Object} [options={}] - Optional request options.
 * @returns {Promise<MenuItemModel|null>} Updated MenuItemModel instance.
 */
export async function updateMenuItem (id, payload, options = {}) {
  const data = await apiClient.put(`/menu-items/${id}`, payload, options)
  return MenuItemModel.fromDto(data?.menuItem)
}

/**
 * Deletes a menu item by ID (Manager only).
 *
 * @param {string} id - Menu item ID.
 * @param {Object} [options={}] - Optional request options.
 * @returns {Promise<Object>} Deletion confirmation payload.
 */
export async function deleteMenuItem (id, options = {}) {
  return apiClient.delete(`/menu-items/${id}`, options)
}
