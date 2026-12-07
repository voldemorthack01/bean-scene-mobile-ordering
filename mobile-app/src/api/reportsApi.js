import apiClient from './apiClient.js'

/**
 * Fetches aggregated order KPIs, area breakdown, and category breakdown (Manager only).
 *
 * @param {{ from?: string, to?: string }} [params={}] - Optional YYYY-MM-DD date range filters.
 * @param {Object} [options={}] - Optional request options.
 * @returns {Promise<Object>} Order activity report summary and breakdowns.
 */
export async function getOrderReport (params = {}, options = {}) {
  return apiClient.get('/reports/orders', { ...options, params })
}
