import apiClient from './apiClient.js'
import OrderModel from '../models/OrderModel.js'

/**
 * Fetches orders with optional status and tableNumber query filters.
 *
 * @param {{ status?: string, tableNumber?: string }} [params={}] - Optional query filters.
 * @param {Object} [options={}] - Optional request options (e.g. AbortController signal).
 * @returns {Promise<Array<OrderModel>>} Array of hydrated OrderModel instances.
 */
export async function getOrders (params = {}, options = {}) {
  const data = await apiClient.get('/orders', { ...options, params })
  const orders = Array.isArray(data?.orders) ? data.orders : []
  return orders.map(OrderModel.fromDto).filter(Boolean)
}

/**
 * Fetches a single order by ID.
 *
 * @param {string} id - Order ID.
 * @param {Object} [options={}] - Optional request options.
 * @returns {Promise<OrderModel|null>} Hydrated OrderModel instance or null.
 */
export async function getOrderById (id, options = {}) {
  const data = await apiClient.get(`/orders/${id}`, options)
  return OrderModel.fromDto(data?.order)
}

/**
 * Submits a new table order to the kitchen queue.
 *
 * @param {{ tableNumber: string, items: Array<Object>, notes?: string }} payload - Order payload.
 * @param {Object} [options={}] - Optional request options.
 * @returns {Promise<OrderModel|null>} Created OrderModel instance.
 */
export async function createOrder (payload, options = {}) {
  const data = await apiClient.post('/orders', payload, options)
  return OrderModel.fromDto(data?.order)
}

/**
 * Updates an existing order's status, notes, or items.
 *
 * @param {string} id - Order ID.
 * @param {{ status?: string, notes?: string, items?: Array<Object> }} payload - Fields to update.
 * @param {Object} [options={}] - Optional request options.
 * @returns {Promise<OrderModel|null>} Updated OrderModel instance.
 */
export async function updateOrder (id, payload, options = {}) {
  const data = await apiClient.put(`/orders/${id}`, payload, options)
  return OrderModel.fromDto(data?.order)
}

/**
 * Deletes an order by ID (Manager only).
 *
 * @param {string} id - Order ID.
 * @param {Object} [options={}] - Optional request options.
 * @returns {Promise<Object>} Deletion confirmation payload.
 */
export async function deleteOrder (id, options = {}) {
  return apiClient.delete(`/orders/${id}`, options)
}
