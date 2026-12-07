/**
 * Represents an authenticated or managed Bean Scene staff member.
 */
export default class StaffUserModel {
  /**
   * Creates a StaffUserModel instance from a staff DTO or plain object.
   *
   * @param {Object} [data={}] - Staff DTO fields matching backend staffDto.
   */
  constructor (data = {}) {
    this.id = data.id ? String(data.id) : ''
    this.firstName = data.firstName || ''
    this.lastName = data.lastName || ''
    this.email = data.email || ''
    this.role = data.role || 'Staff'
    this.isActive = data.isActive !== undefined ? Boolean(data.isActive) : true
    this.createdAt = data.createdAt || null
  }

  /**
   * Returns the staff member's full display name.
   *
   * @returns {string} Combined first and last name.
   */
  getFullName () {
    return `${this.firstName} ${this.lastName}`.trim()
  }

  /**
   * Indicates whether this account holds Manager privileges.
   *
   * @returns {boolean} True when the user's role is Manager.
   */
  isManager () {
    return this.role === 'Manager'
  }

  /**
   * Converts a plain API staff DTO into a StaffUserModel instance.
   *
   * @param {Object|StaffUserModel|null|undefined} dto - Raw staff DTO from the API or storage.
   * @returns {StaffUserModel|null} Hydrated model instance, or null when input is missing.
   */
  static fromDto (dto) {
    if (!dto) {
      return null
    }
    if (dto instanceof StaffUserModel) {
      return dto
    }
    return new StaffUserModel(dto)
  }
}
