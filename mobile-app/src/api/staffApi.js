import apiClient from './apiClient.js'
import StaffUserModel from '../models/StaffUserModel.js'

/**
 * Lists all staff and manager accounts (Manager only).
 *
 * @param {Object} [options={}] - Optional request options.
 * @returns {Promise<Array<StaffUserModel>>} Array of hydrated StaffUserModel instances.
 */
export async function getStaffList (options = {}) {
  const data = await apiClient.get('/staff', options)
  const staff = Array.isArray(data?.staff) ? data.staff : []
  return staff.map(StaffUserModel.fromDto).filter(Boolean)
}

/**
 * Fetches a single staff account by ID (Manager only).
 *
 * @param {string} id - Staff user ID.
 * @param {Object} [options={}] - Optional request options.
 * @returns {Promise<StaffUserModel|null>} Hydrated StaffUserModel instance or null.
 */
export async function getStaffById (id, options = {}) {
  const data = await apiClient.get(`/staff/${id}`, options)
  return StaffUserModel.fromDto(data?.staffMember)
}

/**
 * Creates a new staff or manager account (Manager only).
 *
 * @param {Object} payload - New staff account fields including password.
 * @param {Object} [options={}] - Optional request options.
 * @returns {Promise<StaffUserModel|null>} Created StaffUserModel instance.
 */
export async function createStaff (payload, options = {}) {
  const data = await apiClient.post('/staff', payload, options)
  return StaffUserModel.fromDto(data?.staffMember)
}

/**
 * Updates an existing staff account by ID (Manager only).
 *
 * @param {string} id - Staff user ID.
 * @param {Object} payload - Updated staff account fields.
 * @param {Object} [options={}] - Optional request options.
 * @returns {Promise<StaffUserModel|null>} Updated StaffUserModel instance.
 */
export async function updateStaff (id, payload, options = {}) {
  const data = await apiClient.put(`/staff/${id}`, payload, options)
  return StaffUserModel.fromDto(data?.staffMember)
}

/**
 * Deletes a staff account by ID (Manager only).
 *
 * @param {string} id - Staff user ID.
 * @param {Object} [options={}] - Optional request options.
 * @returns {Promise<Object>} Deletion confirmation payload.
 */
export async function deleteStaff (id, options = {}) {
  return apiClient.delete(`/staff/${id}`, options)
}
